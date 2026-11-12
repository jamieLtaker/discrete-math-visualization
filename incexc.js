const alphabet = "ABCDEFG";

var letters = [];
var f = document.getElementById("venn_frame");
var doc;
var vennSvg;
var paths;

var mouseDown = false;

function vennOnMouseover(e) {
    let path = e.target;
    if (mouseDown) {
        path.setAttribute("class", "selectedVenn");

    }
}
function vennOnMousedown(e) {
    let path = e.target;
    path.setAttribute("class", "selectedVenn");
}

function diagramLoaded() {
    doc = f.contentDocument || f.contentWindow.document;
    vennSvg = doc.getElementById("venn");

    paths = vennSvg.getElementsByTagName("path");
    for (var i = 0; i < paths.length; i++) {
        let path = paths[i];
        path.addEventListener("mousedown", vennOnMousedown);
        path.addEventListener("mouseover", vennOnMouseover);
    }


    doc.body.onmousedown = function() {
        mouseDown = true;

        for (var i = 0; i < paths.length; i++) {
            let path = paths[i];
            path.setAttribute("class", "");

        }
    }
    doc.body.onmouseup = function() {
        mouseDown = false;
    }

}

function loadDiagram(path) {

    f.src = path;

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