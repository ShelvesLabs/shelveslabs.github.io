---
nav: A side tab for a plugin
description: Draw a column of your own beside the Quick Access panel with @shelveslabs/ui, from a space @open-gaming-tools/steam asks the client for, with tabs, a list and its detail, conversations and cards.
---

# A side tab for a plugin

The Quick Access panel keeps a room beside it that the client shows while the panel is wide. A plugin can ask for that room and draw a column of its own in it: tabs along the top, a list in the body and, when the user chooses an item, what the item holds. This guide builds one from three parts that know nothing of each other.

- **The space** comes from [`@open-gaming-tools/steam`](https://open-gaming-tools.github.io/steam/). `createQuickAccessSpace` asks the client for the wide state, says where the room lies and gives the wide state back.
- **The column** comes from `@shelveslabs/ui`. `ShSidecarColumn` draws in whatever space it is handed, and the frame, the tabs and the list are the pieces the library already has.
- **The plugin** joins them: it opens the space after the user's press and hands it to the column.

The column needs only an object with `area()` and `subscribe()`, which is what `createQuickAccessSpace` answers, so no adapter sits between them. A plugin that gets its space some other way hands the column that object instead.

## Open the space

Read the Quick Access place once, make the space and open it when the user presses a control of yours. Opening can be refused, and the panel stays as it was, so keep your content in the panel for that case.

```tsx
import { createClientPlaces, createQuickAccessSpace } from "@open-gaming-tools/steam";

const places = createClientPlaces({ pluginRoot: (el) => el.hasAttribute("data-sh-plugin") });
const space = createQuickAccessSpace({ places });

export function openColumn(): (() => void) | undefined {
  const opening = space.open();
  return opening.ok ? opening.undo : undefined; // otherwise opening.reason says why
}
```

Call `places.read()` when the panel shows. The reasons for a refusal, and when the client ends a space by itself, are in the [`steam` guide](https://open-gaming-tools.github.io/steam/concepts/#space).

## Draw the column

`ShSidecarColumn` follows the space while it is mounted and places itself in the area, in the document the area names. Pass `portal` so the column is drawn in that document; the panel's own code runs in another window.

```tsx
import { createPortal } from "react-dom";
import { ShProvider, ShSidecarColumn, ShSidecarPanel, ShSidecarTabs } from "@shelveslabs/ui";
import { useState } from "react";

export function InboxColumn({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState("inbox");
  return (
    <ShProvider pluginId="my-plugin" surface="sidecar">
      <ShSidecarColumn space={space} label="Inbox" onClose={onClose} portal={createPortal}>
        <ShSidecarPanel
          ariaLabel="Inbox"
          tabs={
            <ShSidecarTabs
              tabs={[
                { id: "inbox", label: "Inbox", count: 3, unread: true },
                { id: "sent", label: "Sent" },
              ]}
              active={tab}
              onChange={setTab}
              onBack={onClose}
              backLabel="Close"
            />
          }
        >
          {/* the body of the active tab */}
        </ShSidecarPanel>
      </ShSidecarColumn>
    </ShProvider>
  );
}
```

B or Escape inside the column calls `onClose`; close the space there with the `undo` that `open()` gave. L1 and R1 switch the tabs wherever the focus is in the panel. `exits` and `onLeave` say which directions may take the focus out and what to do when one does, which depends on the side of the panel the room is on.

Take sizes from the space and the column, not from numbers of your own: the room is measured from the client, and the screen it runs on may not be the one you built on.

## A list and its detail

`ShListDetail` puts a list and what an item holds side by side while they fit, and shows the detail in the list's place when they do not. B in the detail calls `onBack`, and `backTo` names the item that takes the focus back.

```tsx
import { ShListDetail } from "@shelveslabs/ui";

<ShListDetail
  list={<MyList onSelect={setOpen} />}
  detail={open ? <MyDetail id={open} /> : undefined}
  onBack={() => setOpen(null)}
  backTo={open ?? undefined}
  detailLabel="Message"
/>
```

Any list whose items carry `data-sh-id` works as the list.

## Conversations

`@shelveslabs/ui/conversations` draws the pieces of a conversation from your own data and holds none of it:

- `ShConversationList`: one row per conversation, direct, group or channel, with the last event, its time, unread count, favorite and muted marks;
- `ShMessageList`: the messages grouped by author and time, with a line before the first unread one, a button to load older ones and another to jump to new ones;
- `ShComposer`: the field to write in, with a send button, several lines and a busy state;
- `ShConversationTabs`: tabs for the open conversations, with counts;
- `ShTypingNote`: the line that says someone is writing.

```tsx
import { ShComposer, ShConversationList, ShMessageList } from "@shelveslabs/ui/conversations";
```

Your plugin gives the conversations and messages, the text of every label and what sending does. To type on the Deck, `@open-gaming-tools/steam` opens the client's keyboard for the field with `createOnScreenKeyboard`; the composer takes the keys you hand it through `onChange`.

## Cards in a layer

The same space idea works on the other side of the panel. `@shelveslabs/ui/card-layer` draws cards in a space you hand it: `ShCardLayer` is the layer, `ShCardArrangement` lays the cards out as a stack, a list or a grid with an optional leading card, and `ShLayerCard` is one card. The focus enters the cards from the panel through a `createShLayerEntry()` you share with the code that moves it, and leaves them with a direction you choose or B.

## What the Components area already shows

Every piece named here has its own page in [Components](/packages/ui/components/), with live samples of each state, the props from the published types and uses to copy; those pages come from the library's own gallery, so their families are not repeated here.
