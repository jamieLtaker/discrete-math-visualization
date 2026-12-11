
function tokenize(s) {
    // Trim and remove all whitespace
    s = s.trim().replace(/\s+/g, '');

    const operators = new Set(['+', '-', '&']);

    function parse(i = 0) {
        const arr = [];
        let token = '';

        while (i < s.length) {
            const c = s[i];

            if (c === '(') {
                // Flush current token, then recurse for nested list
                if (token) {
                    arr.push(token);
                    token = '';
                }
                const [nested, next] = parse(i + 1);
                arr.push(nested);
                i = next;
            } else if (c === ')') {
                // End of this list
                if (token) arr.push(token);
                return [arr, i + 1];
            } else if (operators.has(c)) {
                // Operator: flush any pending token, then push the operator itself
                if (token) {
                    arr.push(token);
                    token = '';
                }
                arr.push(c);
                i++;
            } else {
                // Accumulate regular token characters
                token += c;
                i++;
            }
        }

        // End of input
        if (token) arr.push(token);
        return [arr, i];
    }

    return parse()[0];
}

function formulaToVennIds(formula) {
    const tokens = tokenize(formula);

    // The 7 exclusive regions of a 3-set Venn diagram
    const regions = [
        { id: "A",     A: true,  B: false, C: false },
        { id: "B",     A: false, B: true,  C: false },
        { id: "C",     A: false, B: false, C: true  },
        { id: "AnB",   A: true,  B: true,  C: false },
        { id: "AnC",   A: true,  B: false, C: true  },
        { id: "BnC",   A: false, B: true,  C: true  },
        { id: "AnBnC", A: true,  B: true,  C: true  },
    ];

    // Evaluate a token tree (array of strings/arrays) against a boolean context
    function evaluate(expr, ctx) {
        if (typeof expr === "string") {
            if (expr === "A") return ctx.A;
            if (expr === "B") return ctx.B;
            if (expr === "C") return ctx.C;
            return false; // unknown token
        }
        if (!Array.isArray(expr) || expr.length === 0) return false;
        if (expr.length === 1) return evaluate(expr[0], ctx);

        // Left-associative binary operators
        let result = evaluate(expr[0], ctx);
        for (let i = 1; i < expr.length - 1; i += 2) {
            const op = expr[i];
            const right = evaluate(expr[i + 1], ctx);
            if (op === "&") result = result && right;
            else if (op === "+") result = result || right;
            else if (op === "-") result = result && !right;
        }
        return result;
    }

    const arr = [];
    for (const region of regions) {
        if (evaluate(tokens, region)) {
            arr.push(region.id);
        }
    }
    return arr;
}


function calcSetRepresentation(selected) {
    let s = new Set(selected);
    let contained = new Set();
    supersets.values().forEach((region) => {
        if (s.isSupersetOf(region)) {
            contained.add(region);
        }
    });



    contained.forEach((item) => {
        contained.forEach((item2) => {
            if (item != item2) {
                if (item.isSubsetOf(item2)) {
                    contained.delete(item);
                }

            }
        });
    });

    return [contained];
}

function calcSetCardinality(selected) {

    let selectedReformatted = new Set();
    selected.forEach((item) => {
        var actualName = trueIdentity.get(item);
        selectedReformatted.add(new Set([actualName]));
    });
    return [selectedReformatted];
}

function getSetRepresentationAsString(selected) {
    let representations = calcSetRepresentation(selected);

    var strs = [];
    representations.forEach((contained)=>{
        let str = "";
        let i = 0;
        contained.forEach((item)=>{
            let match = [...item];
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
        strs.push(str);
    });
    return strs;
}
const alphabet = "ABCDEFG";
function getSetCardinalityAsString(selected) {
    let representations = calcSetCardinality(selected);

    let strs = [];
    representations.forEach((contained)=>{
        let str = "|";
        let i = 0;
        contained.forEach((item)=>{
            let match = [...item];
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
        str += "|";

        strs.push(str);
    });
    return strs;

}

function getPossibilities(sets){
    var arr = ["A", "B", "C", "AnB", "AnC", "BnC", "AnBnC"];
    return arr;
}

function blankRowAndCo(variables) {
    const m = variables.length;
    let coefficientRow = new Array(m);
    coefficientRow = coefficientRow.fill(0, 0, m);
    let coefficient = 0;

    return [coefficientRow, coefficient];

}

function formulaToRowAndCo(variables, formula) {
    const m = variables.length;
    let coefficientRow = new Array(m);
    let coefficient = 0;



    let tuple = formula.split("=");
    if (tuple.length > 2) {
        console.log("Too many equals, I can't handle this");
        return [coefficientRow, coefficient];
    }

    for (let sidei = 0; sidei < tuple.length; sidei++) {
        let side = tuple[sidei];
        let isCoefficient = Number(side);
        let allVennIds = formulaToVennIds(side.replace("|", ""));

        if (!isNaN(isCoefficient)) {
            coefficient = isCoefficient;
        } else {
            let mult = 1;
            if (sidei > 0) {
                mult = -1;
            }

            for (let column = 0; column < m; column++) {
                let whatRowRepresents = variables[column];
                console.log(allVennIds, "Does it contain ", whatRowRepresents);
                if (allVennIds.includes(whatRowRepresents)) {
                    coefficientRow[column] = 1 * mult;
                } else {
                    coefficientRow[column] = 0;
                }
            }
        }

    }

    return [coefficientRow, coefficient];
}


function generateMatrixAndVec(formulae) {
    const sets = ["A", "B", "C"];
    var variables = getPossibilities(sets);

    for (let i = 0; i < formulae.length; i++) {
        formulae[i] = formulae[i].replace("n", "&");
    }

    var mat = [];
    var vec = [];

    for (let i = 0; i < variables.length; i++) {
        let tuple;
        if (i < formulae.length) {
            let formula = formulae[i];
            if (formula.includes("=")) {
                tuple = formulaToRowAndCo(variables, formula);

            } else {
                tuple = blankRowAndCo(variables);
            }

        } else {
            tuple = blankRowAndCo(variables);
        }
        let coefficientRow = tuple[0];
        let coef = tuple[1];
        mat.push(coefficientRow);
        vec.push(coef);
    }

    return [mat, vec];
}

function solveUnderdetermined(A, b) {
  const m = A.length;
  const { Q, R } = math.qr(math.transpose(A));

  // Trim R to m x m and Q to n x m
  const R_trimmed = R.slice(0, m);
  const Q_trimmed = Q.map(row => row.slice(0, m));

  // Solve R^T * y = b using forward substitution (lsolve)
  const y = math.lsolve(math.transpose(R_trimmed), b);

  // Compute x = Q * y
  return math.multiply(Q_trimmed, y);
}

function computeAtomicCounts() {
    /*const tuple = generateMatrixAndVec(formulae);
    const coefficients = tuple[0];
    const constants = tuple[1];

    console.log(coefficients);
    console.log(constants);
    const sol = solveUnderdetermined(coefficients, constants);
    console.log(sol);*/
    return new Map();

}

