const ignored = /\.(?:sha\d+(?:sum)?|md5|sig|asc|pem|json|txt|pdb)$/i;

const osPatterns: Record<string, RegExp> = {
	win: /(?<![a-z])win(?:dows|32|64)?(?![a-z])|\.(?:exe|msi|msix|msixbundle|appx)$/i,
	mac: /(?<![a-z])(?:mac(?:osx?)?|osx|darwin|apple)(?![a-z])|\.(?:dmg|pkg)$/i,
	linux: /(?<![a-z])linux|\.(?:deb|rpm|appimage|flatpak|snap)$/i,
	android: /android|\.apk$/i,
};

const archPatterns: Record<string, RegExp> = {
	'x86-64': /x86[-_]64|amd64|x64|(?:win|linux)64/i,
	'x86-32': /x86(?![-_]64)|i[3-6]86|(?<![\da-z])386|ia32|(?:win|linux)32/i,
	arm64: /arm64|aarch64|armv8/i,
	arm: /(?<![a-z])arm(?!64|v8)/i,
};

export default function isAssetForSystem(name: string, {os, arch}: {os: string; arch: string}): boolean {
	if (ignored.test(name) || !osPatterns[os]?.test(name)) {
		return false;
	}

	// Safari reports `arm` on Apple Silicon, Firefox < 160 reports `aarch64`
	const systemArch = arch === 'aarch64' || (os === 'mac' && arch === 'arm') ? 'arm64' : arch;

	// Assets that don't mention any architecture are considered universal
	const mentioned = Object.keys(archPatterns).filter(key => archPatterns[key].test(name));
	return mentioned.length === 0 || mentioned.includes(systemArch);
}
