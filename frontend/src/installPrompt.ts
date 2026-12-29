import React from "react";

/**
 * Mota: instalar la web como aplicación. Chrome y Edge avisan con "beforeinstallprompt" (solo por HTTPS) y dejan
 * lanzar la instalación desde un botón propio. Los demás navegadores solo la ofrecen en su menú.
 */
interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export type InstallState = "installed" | "available" | "ios" | "insecure" | "manual";

let deferredPrompt: BeforeInstallPromptEvent | undefined;
let installed = false;
const listeners = new Set<() => void>();

const notify = (): void => {
    listeners.forEach(listener => {
        listener();
    });
};

export const listenForInstallPrompt = (): void => {
    window.addEventListener("beforeinstallprompt", (event) => {
        event.preventDefault();
        deferredPrompt = event as BeforeInstallPromptEvent;
        notify();
    });
    window.addEventListener("appinstalled", () => {
        deferredPrompt = undefined;
        installed = true;
        notify();
    });
};

const getInstallState = (): InstallState => {
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as { standalone?: boolean }).standalone === true;

    if (installed || isStandalone) {
        return "installed";
    }
    if (deferredPrompt) {
        return "available";
    }
    // El iPad se presenta como un Mac, pero con pantalla táctil
    if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) {
        return "ios";
    }

    return window.isSecureContext ? "manual" : "insecure";
};

const subscribe = (listener: () => void): (() => void) => {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
};

export const useInstallState = (): InstallState => {
    return React.useSyncExternalStore(subscribe, getInstallState);
};

export const promptInstall = async (): Promise<void> => {
    const event = deferredPrompt;

    if (!event) {
        return;
    }

    // Cada evento solo sirve una vez
    deferredPrompt = undefined;
    try {
        await event.prompt();
        await event.userChoice;
    } finally {
        notify();
    }
};
