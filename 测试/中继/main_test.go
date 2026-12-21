package main

import (
	"bytes"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha1"
	"encoding/base64"
	"encoding/hex"
	"io"
	"net"
	"strconv"
	"testing"
	"time"

	"github.com/pion/logging"
	"github.com/pion/turn/v5"
)

func TestAuthScope(t *testing.T) {
	var entropy [32]byte
	if _, err := rand.Read(entropy[:]); err != nil {
		t.Fatal(err)
	}
	secret := hex.EncodeToString(entropy[:])
	factory := &logging.DefaultLoggerFactory{Writer: io.Discard, DefaultLogLevel: logging.LogLevelDisabled}
	auth := localAuth(secret, factory.NewLogger("auth"))
	now := time.Now().Unix()
	stamp := func(delta int64) string { return strconv.FormatInt(now+delta, 10) }
	name := stamp(60) + ":participant"
	local := &net.UDPAddr{IP: loopback, Port: 12345}
	remote := &net.UDPAddr{IP: net.IPv4(192, 0, 2, 42), Port: 12345}
	_, key, ok := auth(&turn.RequestAttributes{Username: name, Realm: realm, SrcAddr: local})
	mac := hmac.New(sha1.New, []byte(secret))
	mac.Write([]byte(name))
	expected := turn.GenerateAuthKey(name, realm, base64.StdEncoding.EncodeToString(mac.Sum(nil)))
	if !ok || !bytes.Equal(key, expected) {
		t.Fatal("fresh REST credential failed")
	}
	for _, r := range []turn.RequestAttributes{
		{Username: name, Realm: "other", SrcAddr: local},
		{Username: name, Realm: realm, SrcAddr: remote},
		{Username: stamp(0) + ":participant", Realm: realm, SrcAddr: local},
		{Username: stamp(-1) + ":participant", Realm: realm, SrcAddr: local},
		{Username: stamp(60), Realm: realm, SrcAddr: local},
		{Username: stamp(60) + ":", Realm: realm, SrcAddr: local},
	} {
		if _, _, ok := auth(&r); ok {
			t.Fatal("accepted an invalid or expired request")
		}
	}
}

func TestOnlySiblingAllocations(t *testing.T) {
	pool := &localPool{ports: make(map[int]bool)}
	open := func() (net.PacketConn, net.Addr) {
		c, addr, err := pool.AllocatePacketConn(turn.AllocateListenerConfig{Network: "udp4"})
		if err != nil {
			t.Fatal(err)
		}
		t.Cleanup(func() { c.Close() })
		if !localClient(addr) {
			t.Fatal("non-loopback allocation")
		}
		return c, addr
	}
	a, _ := open()
	b, addr := open()
	if _, err := a.WriteTo([]byte("ok"), addr); err != nil {
		t.Fatal(err)
	}
	b.SetReadDeadline(time.Now().Add(time.Second))
	var buf [16]byte
	if n, _, err := b.ReadFrom(buf[:]); err != nil || string(buf[:n]) != "ok" {
		t.Fatal("local relay failed")
	}
	b.Close()
	if _, err := a.WriteTo([]byte("closed"), addr); err != restricted {
		t.Fatal("closed relay still admitted")
	}
	if _, _, err := pool.AllocatePacketConn(turn.AllocateListenerConfig{Network: "udp6"}); err != restricted {
		t.Fatal("IPv6 should be closed")
	}
	other, err := net.ListenUDP("udp4", &net.UDPAddr{IP: loopback})
	if err != nil {
		t.Fatal(err)
	}
	defer other.Close()
	if _, err := a.WriteTo([]byte("unrelated"), other.LocalAddr()); err != restricted {
		t.Fatal("unrelated local port admitted")
	}
}
