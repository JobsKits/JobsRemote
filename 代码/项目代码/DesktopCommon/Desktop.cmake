find_package(Qt6 6.8 REQUIRED COMPONENTS WebEngineWidgets Network)
qt_add_executable(JobsRemote MACOSX_BUNDLE WIN32
    "${CMAKE_CURRENT_LIST_DIR}/main.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Address.h")
target_link_libraries(JobsRemote PRIVATE Qt6::Network Qt6::WebEngineWidgets)
target_compile_features(JobsRemote PRIVATE cxx_std_17)
target_compile_definitions(JobsRemote PRIVATE JR_PLATFORM="${JR_PLATFORM}")
set_target_properties(JobsRemote PROPERTIES
    MACOSX_BUNDLE_GUI_IDENTIFIER com.jobs.jobsremote.desktop
    MACOSX_BUNDLE_BUNDLE_NAME JobsRemote
    MACOSX_BUNDLE_BUNDLE_VERSION 1)
if(MSVC)
    target_compile_options(JobsRemote PRIVATE /utf-8)
endif()
include(CTest)
if(BUILD_TESTING)
    add_executable(RouteTests "${CMAKE_CURRENT_LIST_DIR}/RouteTests.cpp")
    target_link_libraries(RouteTests PRIVATE Qt6::Core)
    add_test(NAME SessionRoutes COMMAND RouteTests)
endif()
install(TARGETS JobsRemote BUNDLE DESTINATION . RUNTIME DESTINATION bin)
