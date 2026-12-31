---
nav: Devices
description: Send a build to a Steam Deck or another device with shps send, and read its log.
---

# Send a build to a device

`shps send` packs your plugin and sends the build to a device over your own ssh; the hub there installs it with its own `install` command, which checks the package, its health and rolls back as for any package. It prints the same SHA-256 as `shps pack`. In the editor, **Send to Device** does the same.

## Add a device once

```sh
npx @shelveshub/plugin-sdk device add deck deck@steamdeck.local
```

Only where to reach the device is kept, by name, in `devices.json` in your configuration folder: never a password. ssh runs with `BatchMode=yes`, so it signs in with your key files or ssh-agent and never asks for a password. Add key sign-in to the device first (`ssh-copy-id deck@steamdeck.local`, or your system's equivalent). `--port` and `--hub` change the ssh port and the hub's command on the device.

`shps device list` shows the devices, and `shps device remove <name>` forgets one.

## Send

```sh
npx @shelveshub/plugin-sdk send deck
```

Sending the same version again replaces it only when the hub's developer mode is on; otherwise the hub refuses it, and `send` shows the hub's answer.

## Read the device

```sh
npx @shelveshub/plugin-sdk device status deck
npx @shelveshub/plugin-sdk device logs deck io.github.you.my-plugin --lines 300
```

Both only read: they change nothing on the device. In the editor, **Show Device Log** prints the plugin's log in the ShelvesHub output, with anything that looks like a secret taken out.
