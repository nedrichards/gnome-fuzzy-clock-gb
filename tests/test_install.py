"""Exercise the checkout installer in a private GNOME data directory."""

import os
from pathlib import Path
import subprocess
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[1]


class InstallTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        home = Path(temp.name)
        self.env = dict(os.environ, HOME=str(home), XDG_DATA_HOME=str(home / "data"))
        self.target = home / "data/gnome-shell/extensions/fuzzy-clock-gb@nedrichards"

    def install(self):
        return subprocess.run([ROOT / "scripts/install-local.sh"], env=self.env,
                              capture_output=True, text=True)

    def test_installs_and_replaces_checkout_links(self):
        for _ in range(2):
            result = self.install()
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertEqual(self.target.readlink(), ROOT)

    def test_preserves_packaged_install(self):
        self.target.mkdir(parents=True)
        existing = self.target / "extension.js"
        existing.write_text("previous version")
        result = self.install()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn(str(self.target), result.stderr)
        self.assertEqual(list(self.target.iterdir()), [existing])
        self.assertEqual(existing.read_text(), "previous version")
