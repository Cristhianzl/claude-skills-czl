import type { Ref } from "react";

export const ProgressMap = ({ ref, labels }: { ref: Ref<HTMLDivElement>; labels: string[] }) => (
  <div ref={ref} className="map">
    <ol>
      {labels.map((label) => (
        <li key={label}>{label}</li>
      ))}
    </ol>
  </div>
);
