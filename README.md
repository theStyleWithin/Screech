# Screech

**Go live. Be heard. By no one.**

A fake, offline livestreaming app (it's a joke). Screech to your heart's content at a procedurally generated audience of yes men.
You deserve to be heard by no one while you are streaming. Have an opinion? Stream it on Screech as if people care.

## Run it

Open `www/index.html` in a browser. There is nothing to install and nothing to build.

## What's in it

- Local accounts, as many as you like. No email, no server
- Switch from the menu under your name, hide an account from the list, or lock one with a PIN
- Export a copy, or eject: save the account to a file, then remove it. Import brings it back
- Channels that are "live": generated yes men streaming about how right you are
- Go live with a title and a category
- Yes Man Chat: agrees with everything, repeats your words back and replies to you by name, with badges and pile-ons
- Channel pages: yours (bio, banner, picture) and one for every yes man you click
- A viewer count that only goes up. Real humans: 0
- Optional camera preview and a mic-powered screech-o-meter. Louder is truer
- Tips in Nods (worth $0.00), polls with no "No", bans that get thanked, clips sent nowhere
- An end-of-stream report. Minds changed: 0
- Nothing about a stream is saved: no video, chat or history. End it and it is gone

## Offline

Nothing is sent or recorded. The page's security policy blocks network requests. Camera and mic are only used if you tick the
box, stay on your device, and stop when you end the stream. Accounts live in your browser's storage, unencrypted. A PIN only stops someone
at the app opening the account. It does not encrypt the data.

## Desktop apps

Linux (AppImage, .deb) and Windows (installer, portable). The **Build desktop apps** workflow builds them, or:

```sh
cd desktop
npm ci
npm start        # run
npm run dist     # build into desktop/dist
```

## Test

```sh
node --test
```

Inspired by [Anti-Social](https://github.com/theStyleWithin/anti-social).

## License

Screech is released under the [REE Open Source License 2.0](LICENSE) (`LicenseRef-REE-2.0`): all of the code and documentation in this repository.
