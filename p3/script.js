function getInputs() {
    const W = parseInt(document.getElementById('capacity').value);
    const weights = document.getElementById('weights').value.split(',').map(item => parseFloat(item.trim()));
    const values = document.getElementById('values').value.split(',').map(item => parseFloat(item.trim()));
    const n = weights.length;

    if (weights.length !== values.length) {
        alert("Помилка: Кількість ваг має збігатися з кількістю цінностей!");
        return null;
    }
    if (isNaN(W) || weights.some(isNaN) || values.some(isNaN)) {
        alert("Помилка: Введіть коректні числа!");
        return null;
    }

    return { W, weights, values, n };
}

function openTab(evt, tabName) {
    let i, tabcontent, tablinks;
    tabcontent = document.getElementsByClassName("tab-content");
    for (i = 0; i < tabcontent.length; i++) tabcontent[i].classList.remove("active");
    tablinks = document.getElementsByClassName("tab-link");
    for (i = 0; i < tablinks.length; i++) tablinks[i].classList.remove("active");
    document.getElementById(tabName).classList.add("active");
    evt.currentTarget.classList.add("active");
}

function solveBruteForce() {
    const data = getInputs();
    if (!data) return;
    const { W, weights, values, n } = data;
    
    let output = document.getElementById('brute-output');
    output.innerHTML = "<b>Перебір усіх комбінацій:</b><br>";
    let maxVal = 0;

    for (let i = 0; i < (1 << n); i++) {
        let curW = 0, curV = 0;
        for (let j = 0; j < n; j++) {
            if ((i >> j) & 1) { curW += weights[j]; curV += values[j]; }
        }
        let status = curW <= W ? "OK" : "Перебір";
        output.innerHTML += `Набір ${i.toString(2).padStart(n, '0')}: Вага ${curW}, Цінність ${curV} (${status})<br>`;
        if (curW <= W && curV > maxVal) maxVal = curV;
    }
    output.innerHTML += `<br><span class="winner">Результат: ${maxVal}</span>`;
}
function solveRecursive() {
    const data = getInputs();
    if (!data) return;
    const { W, weights, values, n } = data;

    let output = document.getElementById('recursive-output');
    output.innerHTML = "<b>Аналіз дерева рішень:</b><br><br>";

    function rec(i, w, indent) {
        let space = "&nbsp;".repeat(indent * 2);
        
         if (i === 0 || w === 0) {
            return 0;
        }

         if (weights[i-1] > w) {
            output.innerHTML += `${space} П${i} (вага ${weights[i-1]}): <span style="color:red">НІ</span> (не влазить)<br>`;
            return rec(i-1, w, indent + 1);
        } else {
            let resWith = values[i-1] + rec(i-1, w - weights[i-1], indent + 2);
            let resWithout = rec(i-1, w, indent + 2);

            if (resWith >= resWithout) {
                output.innerHTML += `${space} П${i} (вага ${weights[i-1]}): <span style="color:green">ТАК</span><br>`;
                return resWith;
            } else {
                output.innerHTML += `${space} П${i} (вага ${weights[i-1]}): <span style="color:orange">НІ</span><br>`;
                return resWithout;
            }
        }
    }

    let res = rec(n, W, 0);
    output.innerHTML += `<br><span class="winner">Кінцевий результат: ${res}</span>`;
}

function solveGreedy() {
    const data = getInputs();
    if (!data) return;
    const { W, weights, values } = data;

    let output = document.getElementById('greedy-output');
    let items = weights.map((w, i) => ({ id: i+1, w, v: values[i], r: values[i]/w }));
    items.sort((a, b) => b.r - a.r);
    
    let curW = 0, curV = 0, log = "<b>Сортування за питомою цінністю (v/w):</b><br>";
    items.forEach(item => {
        if (curW + item.w <= W) {
            curW += item.w; curV += item.v;
            log += `Взято П${item.id} (вага: ${item.w}, v/w: ${item.r.toFixed(2)})<br>`;
        }
    });
    output.innerHTML = log + `<br><span class="winner">Результат: ${curV}</span>`;
}

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function solveDP() {
    const data = getInputs();
    if (!data) return;
    const { W, weights, values, n } = data;

    let container = document.getElementById('dp-matrix');
    container.innerHTML = "<b>Анімація заповнення...</b><br>";

    let dp = Array.from({ length: n + 1 }, () => Array(W + 1).fill(0));
  
    let html = "<table><tr><th>i\\w</th>";
    for(let w=0; w<=W; w++) html += `<th>${w}</th>`;
    html += "</tr>";
    
    for(let i=0; i<=n; i++) {
        html += `<tr id="row-${i}"><td><b>${i}</b></td>`;
        for(let w=0; w<=W; w++) {
            html += `<td id="cell-${i}-${w}">-</td>`;
        }
        html += "</tr>";
    }
    container.innerHTML = html + "</table><p id='dp-res' class='winner'></p>";

    for (let i = 0; i <= n; i++) {
        for (let w = 0; w <= W; w++) {
            let currentCell = document.getElementById(`cell-${i}-${w}`);
            
            currentCell.classList.add('cell-thinking');
            await sleep(20); 
            if (i === 0 || w === 0) {
                dp[i][w] = 0;
            } else if (weights[i-1] <= w) {
                dp[i][w] = Math.max(dp[i-1][w], values[i-1] + dp[i-1][w-weights[i-1]]);
            } else {
                dp[i][w] = dp[i-1][w];
            }

            currentCell.innerText = dp[i][w];
            currentCell.classList.remove('cell-thinking');
            currentCell.classList.add('cell-recorded');
            
            if (i === n && w === W) {
                await sleep(100); 
                currentCell.classList.remove('cell-recorded');
                currentCell.classList.add('cell-final-answer');
            }
        }
    }

    document.getElementById('dp-res').innerHTML = `Фінальний результат знайдено: ${dp[n][W]}`;
}
   
function solveBranchBound() {
    const data = getInputs();
    if (!data) return;
    const { W, weights, values, n } = data;

    let output = document.getElementById('bb-output');
    output.innerHTML = "<b>Розрахунок оцінок (Bound):</b><br>";
    let maxVal = 0;

    function getBound(i, curW, curV) {
        if (curW >= W) return 0;
        let b = curV, tw = curW;
        for (let j = i; j < n; j++) {
            if (tw + weights[j] <= W) {
                tw += weights[j];
                b += values[j];
            } else {
                b += (W - tw) * (values[j] / weights[j]);
                break;
            }
        }
        return b;
    }

    function bb(i, curW, curV) {
        if (i === n) {
            if (curV > maxVal) maxVal = curV;
            return;
        }
        let bound = getBound(i, curW, curV);
        output.innerHTML += `Крок ${i}: оцінка ${bound.toFixed(2)} (при вазі ${curW})<br>`;

        if (bound <= maxVal) {
            output.innerHTML += `<span style="color:red">Відсікання</span><br>`;
            return;
        }
        if (curW + weights[i] <= W) bb(i + 1, curW + weights[i], curV + values[i]);
        bb(i + 1, curW, curV);
    }

    bb(0, 0, 0);
    output.innerHTML += `<br><span class="winner">Фінальний результат: ${maxVal}</span>`;
}