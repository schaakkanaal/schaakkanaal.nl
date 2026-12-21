// Same marker type, radial gradient and opacities as DimitriBot.
export const CHECK_MARKER = { class: "marker-check-glow", slice: "markerSquare" };

function ensureCheckGlowGradient(el) {
    const svg = el.querySelector("svg");
    if (!svg || svg.querySelector("#checkGlowGradient")) return;
    const ns = "http://www.w3.org/2000/svg";
    let defs = svg.querySelector("defs");
    if (!defs) {
        defs = document.createElementNS(ns, "defs");
        svg.insertBefore(defs, svg.firstChild);
    }
    const gradient = document.createElementNS(ns, "radialGradient");
    gradient.setAttribute("id", "checkGlowGradient");
    gradient.setAttribute("cx", "50%");
    gradient.setAttribute("cy", "50%");
    gradient.setAttribute("r", "72%");
    [["0%", "#c92f2f", "0.42"], ["48%", "#d93636", "0.24"], ["100%", "#d93636", "0"]].forEach(([offset, color, opacity]) => {
        const stop = document.createElementNS(ns, "stop");
        stop.setAttribute("offset", offset);
        stop.setAttribute("stop-color", color);
        stop.setAttribute("stop-opacity", opacity);
        gradient.appendChild(stop);
    });
    defs.appendChild(gradient);
}


export function checkedKingSquare(position) {
    if (!position || !position.isCheck()) return null;
    const checkedColor = position.turn();
    const king = position.board().flat().find(piece => piece && piece.type === "k" && piece.color === checkedColor);
    return king?.square ?? null;
}

export function createCheckDisplay(board, el, emptyFen) {
    let revision=0,disposed=false;
    function paint(square) {
        if(disposed)return;
        ensureCheckGlowGradient(el);
        board.removeMarkers(CHECK_MARKER);
        if(square)board.addMarker(CHECK_MARKER,square);
    }
    function clear(){revision++;paint(null)}
    return {
        initial(position){revision++;paint(checkedKingSquare(position))},
        clear,
        async show(position,animate=false){
            const request=++revision;
            const square=checkedKingSquare(position);
            const fen=position?position.fen():emptyFen;
            paint(null);
            await board.setPosition(fen,animate);
            if(request===revision&&!disposed)paint(square);
        },
        dispose(){disposed=true;revision++}
    };
}

