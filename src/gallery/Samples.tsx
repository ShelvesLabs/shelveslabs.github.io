// A component's live samples: they draw in a frame of their own, so that the page's styles and the
// library's stay apart. Without the script, the list of the states shows instead.
import { useEffect, useRef, useState } from "react";
import { addressFor, choiceIn, initialOf, type Picked } from "./surfaces.ts";
import type { Choice } from "./types.ts";

export interface Panel {
  caption: string;
  states: string[];
}

interface Props {
  family: string;
  entry: string;
  title: string;
  page: string;
  panels: Panel[];
  choices: Choice[];
}

const frameAddress = (page: string, query: Picked) => `${page}?${new URLSearchParams(query)}`;

// State labels mark code with backticks.
const withCode = (text: string) =>
  text.split("`").map((part, i) => (i % 2 ? <code key={part}>{part}</code> : part));

function States({ panels, hidden }: { panels: Panel[]; hidden: boolean }) {
  return (
    <ul className="cmp-states" hidden={hidden}>
      {panels.map((panel) => (
        <li key={panel.caption}>
          {panel.caption}: {withCode(panel.states.join("; "))}
        </li>
      ))}
    </ul>
  );
}

interface GroupProps {
  choice: Choice;
  value: string;
  onPick: (key: string, value: string) => void;
}

function ChoiceGroup({ choice, value, onPick }: GroupProps) {
  return (
    <fieldset className="cmp-choice" data-choice={choice.key}>
      <legend>{choice.legend}</legend>
      {choice.values.map((option) => (
        <label key={option}>
          <input
            type="radio"
            name={`cmp-${choice.key}`}
            value={option}
            checked={option === value}
            onChange={() => onPick(choice.key, option)}
          />{" "}
          {option}
        </label>
      ))}
    </fieldset>
  );
}

export default function Samples({ family, entry, title, page, panels, choices }: Props) {
  const [picked, setPicked] = useState(() => initialOf(choices));
  const [src, setSrc] = useState<string>();
  const [drawn, setDrawn] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);

  // The address of the page keeps the choice.
  useEffect(() => {
    const asked = choiceIn(location.search, choices);
    setPicked(asked);
    setSrc(frameAddress(page, { family, entry, ...asked }));
  }, [family, entry, page, choices]);

  // A drawn frame redraws in place; one still loading takes the choice from its address.
  const pick = (key: string, value: string) => {
    const next = { ...picked, [key]: value };
    setPicked(next);
    history.replaceState(history.state, "", addressFor(location.href, next, initialOf(choices)));
    if (drawn) frame.current?.contentWindow?.postMessage({ choice: next }, location.origin);
    else setSrc(frameAddress(page, { family, entry, ...next }));
  };

  return (
    <div className="cmp-samples">
      <div className="cmp-options" hidden={!src}>
        {choices.map((choice) => (
          <ChoiceGroup
            key={choice.key}
            choice={choice}
            value={picked[choice.key] ?? ""}
            onPick={pick}
          />
        ))}
      </div>
      <States panels={panels} hidden={drawn} />
      {src && (
        <iframe
          ref={frame}
          className="cmp-frame"
          title={title}
          loading="lazy"
          src={src}
          onLoad={() => setDrawn(true)}
        />
      )}
    </div>
  );
}
