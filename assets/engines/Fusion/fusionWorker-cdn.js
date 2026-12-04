// Same-origin entry point for Mario's diagnostic ACAS CDN test.
// The browser starts this worker from Schaakkanaal's own origin; the pinned
// upstream ACAS module and its relative dependencies are then loaded as ES modules.
import "https://cdn.jsdelivr.net/gh/Psyyke/A.C.A.S@33826990003d964dc422ac583d21aca341e834ff/app/assets/engines/Fusion/fusionWorker.js";
