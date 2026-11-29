import base64
import tempfile
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

from scripts.macos.update_appcast import IDENTIFIER, add_release, field


class Appcast(unittest.TestCase):
    def test_publish_and_retry_preserve_signed_release_history(self):
        signature = base64.b64encode(bytes(range(64))).decode()
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            feed = root / "appcast.xml"
            for build in (4, 5):
                version = f"1.0.0-alpha.{build}"
                image = root / f"Echo-{version}-macOS-arm64.dmg"
                image.write_bytes(b"fixture")
                info = {
                    "EchoReleaseVersion": version, "CFBundleShortVersionString": "1.0.0",
                    "CFBundleIdentifier": IDENTIFIER, "CFBundleVersion": str(build),
                    "LSMinimumSystemVersion": "15.0",
                }
                add_release(feed, image, info, signature)
                saved = feed.read_bytes()
                add_release(feed, image, info, signature)
                self.assertEqual(feed.read_bytes(), saved)
            items = ET.parse(feed).findall("channel/item")
            self.assertEqual([item.findtext(field("version")) for item in items], ["5", "4"])
            self.assertEqual(items[0].findtext(field("shortVersionString")), version)
            enclosure = items[0].find("enclosure")
            self.assertEqual(enclosure.get("length"), str(image.stat().st_size))
            self.assertEqual(enclosure.get(field("edSignature")), signature)
            self.assertTrue(enclosure.get("url").endswith(f"/v{version}/{image.name}"))
            image.write_bytes(b"different fixture")
            with self.assertRaises(ValueError):
                add_release(feed, image, info, signature)
            self.assertEqual(feed.read_bytes(), saved)
