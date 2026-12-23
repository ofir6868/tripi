"""Adds the filming UI test to the Xcode project, on the build machine only: what ships
stays without it. Run from the root of the repository."""
import pathlib
import shutil

ID = '7A00000000000000000F%04d'
PROJECT = pathlib.Path('ios/TripMaker.xcodeproj/project.pbxproj')
SCHEME = pathlib.Path('ios/TripMaker.xcodeproj/xcshareddata/xcschemes/TripMaker.xcscheme')
APP, ROOT = '7A000000000000000000000A', '7A0000000000000000000001'
(PRODUCT, FOLDER, TARGET, SOURCES, FRAMEWORKS, RESOURCES, PROXY, DEPENDENCY, DEBUG, RELEASE, CONFIGS) = (
    ID % n for n in range(1, 12))


def after(text, mark, new):
    assert text.count(mark) == 1, mark
    return text.replace(mark, mark + new)


def phase(name, key):
    return f'\n\t\t{key} = {{isa = PBX{name}BuildPhase; buildActionMask = 2147483647; files = (); runOnlyForDeploymentPostprocessing = 0; }};'


def config(key, name):
    return (f'\n\t\t{key} = {{isa = XCBuildConfiguration; buildSettings = {{CODE_SIGN_STYLE = Automatic; '
            'CURRENT_PROJECT_VERSION = 1; GENERATE_INFOPLIST_FILE = YES; MARKETING_VERSION = 1.0; '
            'PRODUCT_BUNDLE_IDENTIFIER = il.co.tripmaker.app.film; PRODUCT_NAME = "$(TARGET_NAME)"; '
            f'TEST_TARGET_NAME = TripMaker; }}; name = {name}; }};')


p = PROJECT.read_text()
p = after(p, '/* Begin PBXContainerItemProxy section */', f'\n\t\t{PROXY} = {{isa = PBXContainerItemProxy; containerPortal = {ROOT}; proxyType = 1; remoteGlobalIDString = {APP}; remoteInfo = TripMaker; }};')
p = after(p, '/* Begin PBXFileReference section */', f'\n\t\t{PRODUCT} = {{isa = PBXFileReference; explicitFileType = wrapper.cfbundle; includeInIndex = 0; path = TripMakerFilm.xctest; sourceTree = BUILT_PRODUCTS_DIR; }};')
p = after(p, '/* Begin PBXFileSystemSynchronizedRootGroup section */', f'\n\t\t{FOLDER} = {{isa = PBXFileSystemSynchronizedRootGroup; path = TripMakerFilm; sourceTree = "<group>"; }};')
p = after(p, '/* Begin PBXFrameworksBuildPhase section */', phase('Frameworks', FRAMEWORKS))
p = after(p, '/* Begin PBXResourcesBuildPhase section */', phase('Resources', RESOURCES))
p = after(p, '/* Begin PBXSourcesBuildPhase section */', phase('Sources', SOURCES))
p = after(p, '/* Begin PBXTargetDependency section */', f'\n\t\t{DEPENDENCY} = {{isa = PBXTargetDependency; target = {APP}; targetProxy = {PROXY}; }};')
p = after(p, '/* Begin XCBuildConfiguration section */', config(DEBUG, 'Debug') + config(RELEASE, 'Release'))
p = after(p, '/* Begin XCConfigurationList section */', f'\n\t\t{CONFIGS} = {{isa = XCConfigurationList; buildConfigurations = ({DEBUG}, {RELEASE}); defaultConfigurationIsVisible = 0; defaultConfigurationName = Release; }};')
p = after(p, '/* Begin PBXNativeTarget section */', (
    f'\n\t\t{TARGET} = {{isa = PBXNativeTarget; buildConfigurationList = {CONFIGS}; buildPhases = ({SOURCES}, {FRAMEWORKS}, {RESOURCES}); '
    f'buildRules = (); dependencies = ({DEPENDENCY}); fileSystemSynchronizedGroups = ({FOLDER}); name = TripMakerFilm; '
    f'productName = TripMakerFilm; productReference = {PRODUCT}; productType = "com.apple.product-type.bundle.ui-testing"; }};'))
p = after(p, 'children = (7A0000000000000000000007, ', f'{FOLDER}, ')
p = after(p, 'children = (7A0000000000000000000003, ', f'{PRODUCT}, ')
p = after(p, 'targets = (7A000000000000000000000A, ', f'{TARGET}, ')
p = after(p, 'TargetAttributes = { ', f'{TARGET} = {{ TestTargetID = {APP}; }}; ')
PROJECT.write_text(p)

s = SCHEME.read_text()
s = after(s, '<Testables>', (
    f'<TestableReference skipped="NO"><BuildableReference BuildableIdentifier="primary" BlueprintIdentifier="{TARGET}" '
    'BuildableName="TripMakerFilm.xctest" BlueprintName="TripMakerFilm" ReferencedContainer="container:TripMaker.xcodeproj"/></TestableReference>'))
SCHEME.write_text(s)

folder = pathlib.Path('ios/TripMakerFilm')
folder.mkdir(exist_ok=True)
shutil.copy('tools/ios-film/Film.swift', folder)
