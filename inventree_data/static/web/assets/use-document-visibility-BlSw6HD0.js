import{r as e}from"./index-CO9sav7T.js";function o(){const[n,t]=e.useState("visible");return e.useEffect(()=>{t(document.visibilityState);const i=()=>t(document.visibilityState);return document.addEventListener("visibilitychange",i),()=>document.removeEventListener("visibilitychange",i)},[]),n}export{o as u};
//# sourceMappingURL=use-document-visibility-BlSw6HD0.js.map
