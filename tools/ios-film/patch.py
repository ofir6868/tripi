"""Puts the walk (Walk.swift) into the app, on the build machine only: what ships stays
without it. Run from the root of the repository."""
import pathlib
import shutil

APP = pathlib.Path('ios/TripMaker')


def after(name, mark, new):
    f = APP / name
    s = f.read_text()
    assert s.count(mark) == 1, f'{name}: {mark}'
    f.write_text(s.replace(mark, mark + new))


shutil.copy('tools/ios-film/Walk.swift', APP)
after('App.swift', '        Demo.open(s)\n', '        Task { @MainActor in Walk.start(s) }\n')
after('TripScreen.swift', '        .task { await store.loadTrip(code); looked = true }\n',
      '        .onReceive(NotificationCenter.default.publisher(for: Walk.day)) { n in withAnimation(.snappy) { day = n.object as? Int ?? 1 } }\n')
