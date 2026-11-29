"""Add a signed Echo macOS disk image to the Sparkle feed."""

import argparse
import base64
import os
import plistlib
import re
import subprocess
import tempfile
import xml.etree.ElementTree as ET
from email.utils import formatdate
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
REPO = "https://github.com/Shichaoxx/Echo"
IDENTIFIER = "io.github.shichaoxx.echo.v1"
SPARKLE = "http://www.andymatuschak.org/xml-namespaces/sparkle"
ET.register_namespace("sparkle", SPARKLE)


def field(name):
    return f"{{{SPARKLE}}}{name}"


def bundle_info(image):
    with tempfile.TemporaryDirectory(prefix="echo-appcast-mount-") as mount:
        subprocess.run(["hdiutil", "attach", "-readonly", "-nobrowse", "-quiet", "-mountpoint",
                        mount, image], check=True)
        try:
            return plistlib.loads((Path(mount) / "Echo.app/Contents/Info.plist").read_bytes())
        finally:
            subprocess.run(["hdiutil", "detach", "-quiet", mount], check=True)


def add_release(feed, image, info, signature):
    version = info["EchoReleaseVersion"]
    build = info["CFBundleVersion"]
    if (not re.fullmatch(r"\d+\.\d+\.\d+(?:-[0-9A-Za-z]+(?:[.-][0-9A-Za-z]+)*)?", version)
            or info["CFBundleShortVersionString"] != version.split("-")[0]
            or info["CFBundleIdentifier"] != IDENTIFIER
            or not re.fullmatch(r"[1-9][0-9]*", build)
            or image.name != f"Echo-{version}-macOS-arm64.dmg"):
        raise ValueError("The DMG name, Echo release version, bundle identifier or build number is invalid")
    if len(base64.b64decode(signature, validate=True)) != 64 or image.stat().st_size == 0:
        raise ValueError("Expected an Ed25519 signature of a nonempty DMG")
    enclosure = {
        "url": f"{REPO}/releases/download/v{version}/{image.name}",
        "length": str(image.stat().st_size),
        "type": "application/octet-stream",
        field("edSignature"): signature,
    }
    if feed.exists():
        root = ET.parse(feed).getroot()
        channel = root.find("channel")
        if root.tag != "rss" or channel is None:
            raise ValueError("Invalid existing appcast")
    else:
        root = ET.Element("rss", version="2.0")
        channel = ET.SubElement(root, "channel")
        ET.SubElement(channel, "title").text = "Echo"
        ET.SubElement(channel, "link").text = f"{REPO}/releases"
        ET.SubElement(channel, "description").text = "Echo for macOS"
        ET.SubElement(channel, "language").text = "zh-CN"

    items = channel.findall("item")
    for item in items:
        existing_build = int(item.findtext(field("version")))
        if existing_build == int(build):
            old = item.find("enclosure")
            if (old is not None and old.attrib == enclosure
                    and item.findtext(field("shortVersionString")) == version):
                return
            raise ValueError("This build already appears in the feed with different release metadata")
        if existing_build > int(build) or item.findtext(field("shortVersionString")) == version:
            raise ValueError("Use a new release version and a higher CFBundleVersion")

    item = ET.Element("item")
    ET.SubElement(item, "title").text = f"Echo {version}"
    ET.SubElement(item, "pubDate").text = formatdate(usegmt=True)
    ET.SubElement(item, field("version")).text = build
    ET.SubElement(item, field("shortVersionString")).text = version
    ET.SubElement(item, field("minimumSystemVersion")).text = info["LSMinimumSystemVersion"]
    ET.SubElement(item, "enclosure", enclosure)
    channel.insert(list(channel).index(items[0]) if items else len(channel), item)
    ET.indent(root, "  ")
    feed.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=feed.parent, delete=False) as output:
        temporary = Path(output.name)
        try:
            ET.ElementTree(root).write(output, encoding="utf-8", xml_declaration=True)
            output.write(b"\n")
            output.flush()
            os.replace(temporary, feed)
        finally:
            temporary.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("image", type=Path, help="Exact DMG used as the GitHub Release asset")
    parser.add_argument("--sparkle-bin", type=Path, required=True, help="Sparkle SDK bin directory")
    parser.add_argument("--feed", type=Path, default=ROOT / "updates/appcast.xml")
    args = parser.parse_args()
    info = bundle_info(args.image.resolve())
    public_key = subprocess.check_output([args.sparkle_bin / "generate_keys", "--account", IDENTIFIER, "-p"],
                                         text=True).strip()
    if public_key != info["SUPublicEDKey"]:
        raise SystemExit("The signing account does not match SUPublicEDKey in this DMG")
    signature = subprocess.check_output([args.sparkle_bin / "sign_update", "--account", IDENTIFIER, "-p",
                                         args.image.resolve()], text=True).strip()
    add_release(args.feed, args.image, info, signature)
    print(args.feed)


if __name__ == "__main__":
    main()
