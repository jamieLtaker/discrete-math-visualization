var letters = ["A", "B", "C"];
var f = document.getElementById("venn_frame");
var doc;
var vennSvg;
var paths;

var vennSelection = new Map();

var supersets = new Map([
    ["A", new Set(['A', 'AnB', 'AnC', 'AnBnC'])],
    ["B", new Set(['B', 'AnB', 'BnC', 'AnBnC'])],
    ["C", new Set(['C', 'AnC', 'BnC', 'AnBnC'])],
    ["A&B", new Set(['AnB', 'AnBnC'])],
    ["A&C", new Set(['AnC', 'AnBnC'])],
    ["B&C", new Set(['BnC', 'AnBnC'])],
    ["A&B&C", new Set(['AnBnC'])],

    ["A-(B+C)", new Set(['A'])],
    ["B-(A+C)", new Set(['B'])],
    ["C-(A+B)", new Set(['C'])],

    ["(A&B)-C", new Set(['AnB'])],
    ["(A&C)-B", new Set(['AnC'])],
    ["(B&C)-A", new Set(['BnC'])],

    ["(A-B)", new Set(['A', 'AnC'])],
    ["(A-C)", new Set(['A', 'AnB'])],
    ["(B-A)", new Set(['B', 'BnC'])],
    ["(B-C)", new Set(['B', 'AnB'])],
    ["(C-A)", new Set(['C', 'BnC'])],
    ["(C-B)", new Set(['C', 'AnC'])],
]);

var trueIdentity = new Map([
    ["A", "(A-(B+C))"],
    ["B", "(B-(A+C))"],
    ["C", "(C-(A+B))"],
    ["AnB", "(A&B-C)"],
    ["AnC", "(A&C-B)"],
    ["BnC", "(B&C-A)"],
    ["AnBnC", "(AnBnC)"],
]);

let isUpdating = false;

function forceSelect(selected) {
    for (var i = 0; i < paths.length; i++) {
        let path = paths[i];
        let id = path.getAttribute("id");
        if (selected.includes(id)) {
            path.setAttribute("class", "selectedVenn");
            vennSelection.set(id, true);
        } else {
            path.setAttribute("class", "");
            vennSelection.set(id, false);
        }
    }
}

function clearChildren(e) {
    let child = e.lastElementChild;
    while (child) {
        e.removeChild(child);
        child = e.lastElementChild;
    }
}

// Single static operation input (replace the old multi-op table/template usage)
const operationInput = document.getElementById("operation_input");
function selectionToFormula(selectedIds) {
    if (!selectedIds || selectedIds.length === 0) return "";

    const selected = new Set(selectedIds);
    const candidates = []; // { expr, regions: Set, len }

    // Helper: try to add a formula if it only covers selected regions
    function tryAdd(expr) {
        if (!expr) return;
        try {
            const ids = formulaToVennIds(expr);
            if (!ids || ids.length === 0) return;
            const regs = new Set(ids);
            for (const r of regs) {
                if (!selected.has(r)) return; // introduces extra region
            }
            candidates.push({ expr, regions: regs, len: expr.length });
        } catch (_) {}
    }

    // 1. Everything already known to be good (supersets + trueIdentity)
    if (typeof supersets !== "undefined") {
        for (const [expr] of supersets) tryAdd(expr);
    }
    for (const id of selectedIds) {
        tryAdd(trueIdentity.get(id) || id);
    }

    // 2. Dynamically generated short patterns (generalises with `letters`)
    if (typeof letters !== "undefined" && letters.length) {
        const L = letters;

        // Singles and full union
        L.forEach(l => tryAdd(l));
        tryAdd(L.join("+"));
        tryAdd(`(${L.join("+")})`);

        // Differences of the form X-(others) and (others)-X
        for (let i = 0; i < L.length; i++) {
            const x = L[i];
            const others = L.filter((_, j) => j !== i);
            if (others.length === 0) continue;
            const o = others.join("+");
            tryAdd(`${x}-(${o})`);
            tryAdd(`(${x}-(${o}))`);
            tryAdd(`(${o})-${x}`);
            tryAdd(`(${o}-${x})`);
        }

        // Pairwise and triple intersections
        for (let i = 0; i < L.length; i++) {
            for (let j = i + 1; j < L.length; j++) {
                tryAdd(`${L[i]}&${L[j]}`);
                tryAdd(`(${L[i]}&${L[j]})`);
            }
        }
        if (L.length >= 3) {
            tryAdd(L.slice(0, 3).join("&"));
            tryAdd(`(${L.slice(0, 3).join("&")})`);
        }

        // A few high-value compound patterns for 3 sets
        if (L.length === 3) {
            const [A, B, C] = L;
            [
                `(${B}+${C})-${A}`,
                `(${A}+${C})-${B}`,
                `(${A}+${B})-${C}`,
                `(${B}-${A})+${C}`,
                `(${C}-${A})+${B}`,
                `(${A}-${B})+${C}`,
                `(${A}-${C})+${B}`,
                `(${B}+${C})-${A} + ${A}&${B}&${C}`,
                `(${B}+${C})-${A} + AnBnC`,
            ].forEach(tryAdd);
        }
    }

    // Remove duplicates
    const unique = [];
    const seen = new Set();
    for (const c of candidates) {
        if (!seen.has(c.expr)) {
            seen.add(c.expr);
            unique.push(c);
        }
    }

    // Exact-cover search minimising total character length
    let best = null;
    let bestLen = Infinity;

    function search(start, remaining, chosen, currentLen) {
        if (remaining.size === 0) {
            if (currentLen < bestLen) {
                bestLen = currentLen;
                best = chosen.slice();
            }
            return;
        }
        if (currentLen >= bestLen) return;

        for (let i = start; i < unique.length; i++) {
            const cand = unique[i];
            let fits = true;
            for (const r of cand.regions) {
                if (!remaining.has(r)) { fits = false; break; }
            }
            if (!fits) continue;

            const next = new Set(remaining);
            cand.regions.forEach(r => next.delete(r));

            chosen.push(cand.expr);
            search(i + 1, next, chosen, currentLen + cand.len + (chosen.length > 1 ? 3 : 0)); // +3 for " + "
            chosen.pop();
        }
    }

    search(0, new Set(selected), [], 0);

    if (best && best.length) {
        return best.join(" + ");
    }

    // Absolute fallback
    return selectedIds.map(id => trueIdentity.get(id) || id).join(" + ");
}

function updateFromInput() {
    if (isUpdating) return;
    isUpdating = true;
    const op = operationInput.value.trim();
    forceSelect(op.length > 0 ? formulaToVennIds(op) : []);
    isUpdating = false;
}

// Only single-letter sets get direct user input
const letterValues = new Map();   // "A" → 7, "B" → 123, etc.

// HTML container for the letter inputs (add this to your page)
/*
<div id="letter_inputs">
  <h4>Set Sizes</h4>
  <div id="letter_input_container"></div>
</div>
*/
const letterInputContainer = document.getElementById("letter_input_container");

function updateLetterInputs() {
    if (!letterInputContainer) return;
    letterInputContainer.innerHTML = "";

    // `letters` is the global array already used by your Venn code (['A','B','C',...])
    (letters || ["A", "B", "C"]).forEach(letter => {
        const wrapper = document.createElement("div");
        wrapper.style.marginBottom = "4px";

        const label = document.createElement("label");
        label.textContent = letter + " = ";
        label.htmlFor = "letter_" + letter;

        const input = document.createElement("input");
        input.type = "number";
        input.min = "0";
        input.id = "letter_" + letter;
        input.value = letterValues.get(letter) ?? 0;
        input.style.width = "80px";
        input.addEventListener("input", () => {
            letterValues.set(letter, Number(input.value) || 0);
            refreshAtomicLabels();
        });

        wrapper.appendChild(label);
        wrapper.appendChild(input);
        letterInputContainer.appendChild(wrapper);
    });
}

/**
 * Compute atomic-region cardinalities from the single-letter values.
 * Returns Map<regionId, string>
 *
 * Replace the body with your real inclusion-exclusion / distribution logic.
 * The version below is only a placeholder so the rest of the UI works.
 */
function computeAtomicCounts() {
    const result = new Map();

    // Placeholder: put each letter’s value on its exclusive region, 0 elsewhere.
    // You will replace this with proper atomic calculation.
    const regions = ["A", "B", "C", "AnB", "AnC", "BnC", "AnBnC"];
    regions.forEach(r => result.set(r, "0"));

    letterValues.forEach((value, letter) => {
        if (result.has(letter)) {
            result.set(letter, String(value));
        }
    });

    return result;
}

// Push computed atomic counts into the SVG labels
function refreshAtomicLabels() {
    if (!doc) return;
    const counts = computeAtomicCounts();
    counts.forEach((countStr, region) => {
        const el = doc.getElementById("label_" + region);
        if (el) el.textContent = countStr;
    });
}

// Updated selectionUpdated
function selectionUpdated() {
    if (isUpdating) return;
    isUpdating = true;

    const all = [];
    vennSelection.forEach((selected, key) => {
        if (selected) all.push(key);
    });

    const formula = selectionToFormula(all);
    if (operationInput && operationInput.value !== formula) {
        operationInput.value = formula;
    }

    // Always refresh the atomic cardinality labels
    refreshAtomicLabels();

    isUpdating = false;
}

// Call these at the right times:
// - after diagram loads: updateLetterInputs(); refreshAtomicLabels();
// - whenever the number of sets changes: updateLetterInputs();

function vennOnMousedown(e) {
    let path = e.target;
    let id = path.getAttribute("id");
    let selected = vennSelection.get(id);

    if (selected) {
        vennSelection.set(id, false);
        path.setAttribute("class", "");
    } else {
        vennSelection.set(id, true);
        path.setAttribute("class", "selectedVenn");
    }
    selectionUpdated();
}

function diagramLoaded() {
    doc = f.contentDocument || f.contentWindow.document;
    vennSvg = doc.getElementById("venn");

    paths = vennSvg.getElementsByTagName("path");
    for (var i = 0; i < paths.length; i++) {
        let path = paths[i];
        path.addEventListener("mousedown", vennOnMousedown);
    }
}

function loadDiagram(path) {
    f.src = path;
    vennSelection = new Map();
    updateLetterInputs(); refreshAtomicLabels();
}

function setAmount(val) {
    letters = [];
    for (i = 0; i < val; i++) {
        letters.push(alphabet[i]);
    }
    loadDiagram("venn" + val + ".html");
}

function setAmountUpdated(e) {
    let val = e.target.value;
    setAmount(val);
}

const setAmtElement = document.getElementById("set_amt");
setAmtElement.addEventListener("input", setAmountUpdated);

f.addEventListener("load", diagramLoaded);
setAmount(setAmtElement.value);

// Wire the single operation box
if (operationInput) {
    operationInput.addEventListener("input", updateFromInput);
    operationInput.addEventListener("change", updateFromInput);
}