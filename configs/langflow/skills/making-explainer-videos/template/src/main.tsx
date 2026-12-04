import "@fontsource-variable/inter/opsz.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import { createRoot } from "react-dom/client";
import { Film } from "./engine/Film";
import "./theme.css";
import "./film.css";

document.fonts.ready.then(() => createRoot(document.getElementById("root")!).render(<Film />));
