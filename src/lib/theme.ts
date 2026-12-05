// Light / dark ("flashlight") mode, shared by the server layout and client code.

export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "memeory-theme";
export const THEME_CHANGE_EVENT = "memeory-theme-change";

// This tiny script runs in <head> BEFORE the page paints. It reads the saved
// theme (or the OS preference) and adds the "dark" class to <html> right away,
// so dark-mode users never see a white flash while React loads.
// (Pattern from the Next.js guide "How to prevent flash before hydration".)
export const themeScript = `(function(){try{
var t=localStorage.getItem("${THEME_STORAGE_KEY}");
if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}
var r=document.documentElement;
if(t==="dark"){r.classList.add("dark")}
r.style.colorScheme=t;
}catch(e){}})()`;
