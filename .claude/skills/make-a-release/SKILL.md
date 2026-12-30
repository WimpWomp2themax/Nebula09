---
name: make-a-release
description: Use when the owner asks for a release, a new version, a version number change, or a new Windows app (.exe) or Debian package (.deb) for players to download. Gives every step in order, and where to stop and ask.
---

# Make a release

A release is a version number, two files and a page on GitHub that agree. Do all of it or none of it.

## 1. Choose the version

- `gh release view` shows the newest release. `package.json` holds the version of the code.
- If `package.json` is already ahead of the newest release, that version was never released: use it, and skip step 2.
- Otherwise propose the next number, and the owner chooses. Each release since `v1.1.0` raised only the last part.
- Never release a number twice. An installed app tells its player about a release only when the number is higher.
  If a release is wrong, make the next one.

## 2. Change the version

`npm version <version> --no-git-tag-version` changes `package.json` and `package-lock.json`, and makes no tag. No other
file holds the version. Commit it as `Bump version to <version>`.

## 3. Build both files, in this order

1. `npm run check`, then `npm run serve`: look at the page, and ask the owner to listen to it.
2. `npm run build:exe` builds the page, then makes `release/NEBULA09.exe`. It needs the internet the first time.
3. `npm run build:deb` makes `release/nebula09_<version>_all.deb`. It does **not** build the page. It packs the `dist/`
   that is there, so run it straight after `build:exe`. It needs the program `dpkg-deb`.
4. Compare the sizes with the last release: `gh release view --json assets -q '.assets[]|"\(.name) \(.size)"'`.

Which computer the earlier files were built on is not written down. If a build fails on this one, ask the owner.

## 4. Write the notes

Read `git log v<last version>..HEAD --oneline`, and the earlier notes with `gh release view`. Write to a file what a
player will notice: one line, then a short list.

## 5. Stop and ask: the tag and the upload

Show the owner the version, the notes, the two files and what you could not try. Ask whether they can try the two
apps, and whether to push the commit, push the tag and upload the files. After a yes:

```bash
git push origin HEAD:main
git tag v<version> && git push origin v<version>
gh release create v<version> release/NEBULA09.exe release/nebula09_<version>_all.deb \
  --draft --verify-tag --title "NEBULA 09 v<version>" --notes-file <notes file>
```

Players do not see a draft.

## 6. Stop and ask: the website and the release

Ask whether to update the website and make the release public. One yes covers both if you name both. Do the website
first, with `.claude/skills/update-the-website/SKILL.md`: a site older than the newest release tells its visitors that
a newer version is out. Then `gh release edit v<version> --draft=false`.

## 7. Check what players get

- `gh release view` shows the new version and both files, and the website's console says `NEBULA 09 v<version>`.
- Every link in the README answers `200`:

```bash
grep -oE 'https://[^)> ]+' README.md | sort -u | while read -r url; do
  echo "$(curl -sIL -o /dev/null -w '%{http_code}' "$url") $url"
done
```

## Tell the owner

The release's address, what is new for players, the links you checked, and what nobody has tried yet (the Windows app,
the Debian package, a phone). If you stopped partway, say which steps are done and what is public now.
