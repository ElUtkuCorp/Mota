import { createRoot } from "react-dom/client";
import "./i18n";
import App from "./App";
import {listenForInstallPrompt} from "./installPrompt";

// Mota: el navegador lo ofrece una sola vez, al cargar, antes de llegar a la página de ajustes
listenForInstallPrompt();

// @ts-ignore
const root = createRoot(document.getElementById("root"));

root.render(<App/>);
