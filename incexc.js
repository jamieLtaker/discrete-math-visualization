const alphabet = "ABCDEFG";

var letters = [];
var f = document.getElementById("venn_frame");
var doc;
var vennSvg;
var paths;

var vennSelection = new Map();
//const universal = new Set(['A', 'B', 'C', 'AnB', 'AnC', 'BnC', 'AnBnC']);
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

    //["(A+B-C)", new Set(['A', 'B', 'AnB'])],
    //["(B+C-A)", new Set(['B', 'C', 'BnC'])],
    //["(A+C-B)", new Set(['A', 'C', 'AnC'])],
]);

function calSetRep(selected) {
    let s = new Set(selected);
    let contained = new Set();
    supersets.values().forEach((region) => {
        if (s.isSupersetOf(region)) {
            contained.add(region);
        }
    });
    console.log(contained);



    contained.forEach((item) => {
        contained.forEach((item2) => {
            if (item != item2) {
                if (item.isSubsetOf(item2)) {
                    contained.delete(item);
                }

            }
        });
    });
    return contained;
}

function calcSetReps(selected) {
    let contained = calSetRep(selected);


    let str = "";
    let i = 0;
    contained.forEach((item)=>{
        let match = null;
        supersets.keys().forEach((k) => {
            let v = supersets.get(k);
            if (item == v) {
                match = k;
            }
        });
        if (i > 0) {
            str +="+" + match;

        } else {
            str +=  match ;
        }
        i += 1;
    });
    return str;
}


function clearChildren(e) {
    let child = e.lastElementChild;
    while (child) {
        e.removeChild(child);
        child = e.lastElementChild;
    }
}


const representTemplate = document.querySelector("#rep_template");
const repSelectionTable = document.getElementById("rep_selection");
const repCountTable = document.getElementById("rep_count");
function selectionUpdated() {
    let all = [];
    vennSelection.keys().forEach((key) => {
        if (vennSelection.get(key)) {
            all.push(key);
        }
    });

    clearChildren(repSelectionTable);
    clearChildren(repCountTable);

    let selectionReps = [calcSetReps(all)];

    selectionReps.forEach((item) => {
        const clone = document.importNode(representTemplate.content, true);
        clone.querySelector("input").value = item;
        repSelectionTable.appendChild(clone);
    });
}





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
setAmount(setAmtElement.value);
setAmtElement.addEventListener("input", setAmountUpdated);

f.addEventListener("load", diagramLoaded);