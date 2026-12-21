// Command turntest runs one local UDP TURN fixture for JobsRemote browser tests.
package main

import (
	"errors"
	"fmt"
	"io"
	"net"
	"os"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/pion/logging"
	"github.com/pion/turn/v5"
)

const realm = "jobsremote.local"

var loopback = net.IPv4(127, 0, 0, 1)
var restricted = errors.New("only this fixture's active IPv4 UDP relays are allowed")

// A permission is scoped to an IP, but several unrelated processes may use
// loopback. Bound every read/write to sockets allocated by this fixture.
type localPool struct {
	mu    sync.RWMutex
	ports map[int]bool
}

type guardedSocket struct {
	net.PacketConn
	pool *localPool
	port int
}

func (p *localPool) Validate() error { return nil }

func (p *localPool) AllocatePacketConn(cfg turn.AllocateListenerConfig) (net.PacketConn, net.Addr, error) {
	if cfg.Network != "udp4" || cfg.RequestedPort != 0 {
		return nil, nil, restricted
	}
	sock, err := net.ListenUDP("udp4", &net.UDPAddr{IP: loopback})
	if err != nil {
		return nil, nil, err
	}
	allocated := sock.LocalAddr().(*net.UDPAddr)
	p.mu.Lock()
	p.ports[allocated.Port] = true
	p.mu.Unlock()
	return &guardedSocket{sock, p, allocated.Port}, allocated, nil
}

func (*localPool) AllocateListener(turn.AllocateListenerConfig) (net.Listener, net.Addr, error) {
	return nil, nil, restricted
}

func (*localPool) AllocateConn(turn.AllocateConnConfig) (net.Conn, error) {
	return nil, restricted
}

func (p *localPool) permits(addr net.Addr) bool {
	a, ok := addr.(*net.UDPAddr)
	return ok && a.IP.Equal(loopback) && p.ports[a.Port]
}

func (s *guardedSocket) ReadFrom(b []byte) (int, net.Addr, error) {
	for {
		n, addr, err := s.PacketConn.ReadFrom(b)
		if err != nil {
			return n, addr, err
		}
		s.pool.mu.RLock()
		ok := s.pool.permits(addr)
		s.pool.mu.RUnlock()
		if ok {
			return n, addr, nil
		}
	}
}

func (s *guardedSocket) WriteTo(b []byte, addr net.Addr) (int, error) {
	s.pool.mu.RLock()
	defer s.pool.mu.RUnlock()
	if !s.pool.permits(addr) {
		return 0, restricted
	}
	return s.PacketConn.WriteTo(b, addr)
}

func (s *guardedSocket) Close() error {
	s.pool.mu.Lock()
	defer s.pool.mu.Unlock()
	delete(s.pool.ports, s.port)
	return s.PacketConn.Close()
}

func localClient(addr net.Addr) bool {
	a, ok := addr.(*net.UDPAddr)
	return ok && a.IP.Equal(loopback)
}

func localAuth(secret string, logger logging.LeveledLogger) turn.AuthHandler {
	verify := turn.LongTermTURNRESTAuthHandler(secret, logger)
	return func(r *turn.RequestAttributes) (string, []byte, bool) {
		stamp, id, ok := strings.Cut(r.Username, ":")
		deadline, err := strconv.ParseInt(stamp, 10, 64)
		if !ok || err != nil || id == "" || deadline <= time.Now().Unix() || r.Realm != realm || !localClient(r.SrcAddr) {
			return "", nil, false
		}
		return verify(r)
	}
}

func run() error {
	// Read the secret once from a private pipe. EOF on that pipe ends the test.
	var secret [64]byte
	if _, err := io.ReadFull(os.Stdin, secret[:]); err != nil {
		return err
	}
	listener, err := net.ListenUDP("udp4", &net.UDPAddr{IP: loopback})
	if err != nil {
		return err
	}
	defer listener.Close()
	loggers := &logging.DefaultLoggerFactory{Writer: io.Discard, DefaultLogLevel: logging.LogLevelDisabled}
	server, err := turn.NewServer(turn.ServerConfig{
		Realm: realm, LoggerFactory: loggers,
		AuthHandler: localAuth(string(secret[:]), loggers.NewLogger("auth")),
		PacketConnConfigs: []turn.PacketConnConfig{{
			PacketConn:            listener,
			RelayAddressGenerator: &localPool{ports: make(map[int]bool)},
			PermissionHandler:     func(addr net.Addr, peer net.IP) bool { return localClient(addr) && peer.Equal(loopback) },
		}},
	})
	if err != nil {
		return err
	}
	defer server.Close()
	if _, err = fmt.Println(listener.LocalAddr().(*net.UDPAddr).Port); err != nil {
		return err
	}
	_, err = io.Copy(io.Discard, os.Stdin)
	return err
}

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, "local TURN startup or pipe failed")
		os.Exit(1)
	}
}
