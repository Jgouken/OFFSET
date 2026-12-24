const cards = [
    "DRE1",
    "DRE2",
    "DRE3",
    "DRS1",
    "DRS2",
    "DRS3",
    "DRF1",
    "DRF2",
    "DRF3",
    "DGE1",
    "DGE2",
    "DGE3",
    "DGS1",
    "DGS2",
    "DGS3",
    "DGF1",
    "DGF2",
    "DGF3",
    "DPE1",
    "DPE2",
    "DPE3",
    "DPS1",
    "DPS2",
    "DPS3",
    "DPF1",
    "DPF2",
    "DPF3",
    "SRE1",
    "SRE2",
    "SRE3",
    "SRS1",
    "SRS2",
    "SRS3",
    "SRF1",
    "SRF2",
    "SRF3",
    "SGE1",
    "SGE2",
    "SGE3",
    "SGS1",
    "SGS2",
    "SGS3",
    "SGF1",
    "SGF2",
    "SGF3",
    "SPE1",
    "SPE2",
    "SPE3",
    "SPS1",
    "SPS2",
    "SPS3",
    "SPF1",
    "SPF2",
    "SPF3",
    "ORE1",
    "ORE2",
    "ORE3",
    "ORS1",
    "ORS2",
    "ORS3",
    "ORF1",
    "ORF2",
    "ORF3",
    "OGE1",
    "OGE2",
    "OGE3",
    "OGS1",
    "OGS2",
    "OGS3",
    "OGF1",
    "OGF2",
    "OGF3",
    "OPE1",
    "OPE2",
    "OPE3",
    "OPS1",
    "OPS2",
    "OPS3",
    "OPF1",
    "OPF2",
    "OPF3"
]
const cardObjects = cards.map(card => {
    return convertCardToObject(card)
})

const setStreakElement = document.getElementById("setStreak")
const setsFoundElement = document.getElementById("setsFound")

function readStoredArray(key) {
    try {
        const value = JSON.parse(localStorage.getItem(key))
        return Array.isArray(value) ? value : null
    } catch {
        return null
    }
}

const cardSet = new Set(cards)

function normalizeSavedBoard(savedCards) {
    const activeCards = [...new Set(savedCards.filter(card => cardSet.has(card)))].slice(0, 12)
    if (activeCards.length < 12) {
        const remainingCards = shuffleDeck(cards.filter(card => !activeCards.includes(card)))
        activeCards.push(...remainingCards.slice(0, 12 - activeCards.length))
    }
    return activeCards
}

function normalizeDeck(deckCards, excludedCards) {
    const excluded = new Set(excludedCards)
    const availableDeck = [...new Set(deckCards)].filter(card => cardSet.has(card) && !excluded.has(card))
    const availableSet = new Set(availableDeck)
    const missingCards = cards.filter(card => !excluded.has(card) && !availableSet.has(card))
    return availableDeck.concat(shuffleDeck(missingCards))
}

var starting = true
var savedBoard = readStoredArray("board")
if (savedBoard !== null) savedBoard = normalizeSavedBoard(savedBoard)
var savedDeck = readStoredArray("deck")
var deck = normalizeDeck(savedDeck !== null ? savedDeck : shuffleDeck([...cards]), savedBoard || [])
var board = []
var selected = []
var sets = []
var messageQueue = []
var setShowerIndex = Number(localStorage.getItem("setShowerIndex")) || 0
var setHintIndex = Number(localStorage.getItem("setHintIndex")) || 0
var hintUsed = localStorage.getItem("hintUsed") == "true" || false
var showSetUsed = localStorage.getItem("showSetUsed") == "true" || false
var selectable = true
var darkMode = localStorage.getItem("darkMode") == "1"
var mute = false
var playerMode = localStorage.getItem("mode") || "classic"

const reloaded = savedBoard != null
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

function persistGameState() {
    localStorage.setItem("board", JSON.stringify(board))
    localStorage.setItem("deck", JSON.stringify(deck))
    savedBoard = [...board]
    savedDeck = [...deck]
}

function ensureDeckHas(minCards, excludedCards = board) {
    deck = normalizeDeck(deck, excludedCards)
    if (deck.length >= minCards) return

    const availableCards = cards.filter(c => !excludedCards.includes(c) && !deck.includes(c))
    if (availableCards.length < 1) return

    deck = deck.concat(shuffleDeck(availableCards))
}

function isDark() {
    if ((playerMode !== "truedark" && playerMode !== "darkdecay") || !__trueDarkOverlay) return false;
    else return true;
}

function startup() {
    toggleDarkMode(true)

    if (!localStorage.getItem("setsFound")) localStorage.setItem("setsFound", 0)
    if (!localStorage.getItem("setStreak")) localStorage.setItem("setStreak", 0)
    if (!localStorage.getItem("darkMode")) localStorage.setItem("darkMode", 0)
    if (!localStorage.getItem("showStats")) localStorage.setItem("showStats", true)
    if (!localStorage.getItem("mode")) localStorage.setItem("mode", "classic")

    setsFoundElement.innerText = localStorage.getItem("setsFound")
    setStreakElement.innerText = localStorage.getItem("setStreak")
    darkMode = localStorage.getItem("darkMode") == "1"

    updateStatsVisibility();
    changeMode(playerMode);

    setInterval(() => {
        if (!selectable) return;

        if (playerMode == "decay" || playerMode == "darkdecay") {
            ensureDeckHas(1)
            var newCard = deck.shift()

            var cardIndex = Math.floor(Math.random() * board.length)
            if (selected.includes(cardIndex)) pickDifferentCard();

            function pickDifferentCard() {
                cardIndex = Math.floor(Math.random() * board.length)
                if (selected.includes(cardIndex)) pickDifferentCard()
            }

            board[cardIndex] = newCard
            setCell(cardIndex, newCard)
            deselectCells()
            findSets()
        }

    }, 10000);
}

function toggleDarkMode(check = false) {
    if (!check) {
        if (localStorage.getItem("darkMode") == "0") {
            localStorage.setItem("darkMode", 1)
            darkMode = true
        } else {
            localStorage.setItem("darkMode", 0)
            darkMode = false
        }
    }

    if (darkMode) document.getElementById("darkmode").innerHTML = `<i class="fa fa-moon"></i>`
    else document.getElementById("darkmode").innerHTML = `<i class="fa fa-sun"></i>`

    for (let i = 0; i < 12; i++) {
        getCell(i).style.background = darkMode ? "#333333" : "white"
        getCell(i).style.borderColor = darkMode ? "var(--dark-cell-bg)" : "var(--cell-border)"
        if (board.length > 0) setCell(i, board[i])
    }
    if (board.length < 1) redrawGame(false)
    document.getElementById("inner-grid").style.background = darkMode ? "var(--dark-cell-bg)" : "#c9c9c9"
}

function toggleMute() {
    if (mute) {
        mute = false
        showMessage("Unmuted 🔔", "darkgreen", 2000)
        document.getElementById("mute").innerHTML = `<i class="fa fa-bell"></i>`
    }
    else {
        mute = true
        document.getElementById("mute").innerHTML = `<i class="fa fa-bell-slash"></i>`
    }
}

async function setCards() {
    if (starting && savedBoard) {
        board = [...savedBoard]
        for (let i = 0; i < 12; i++) {
            setCell(i, board[i])
            await new Promise(resolve => setTimeout(resolve, 20));
        }
    } else {
        board = []
        ensureDeckHas(12, board)
        for (let i = 0; i < 12; i++) {
            let card = deck.shift()
            board.push(card)
            setCell(i, card)
            await new Promise(resolve => setTimeout(resolve, 20));
        }
    }
    persistGameState()
    starting = false
    findSets()
}

function shuffleDeck(deckArray) {
    for (let i = 0; i < deckArray.length; i++) {
        let randIndex = Math.floor((Math.random() * (deckArray.length - i)) + i)
        let temp = deckArray[i];
        deckArray[i] = deckArray[randIndex];
        deckArray[randIndex] = temp;
    }
    console.log(deckArray)
    return deckArray
}

function redrawGame(breakStreak) {
    disableButtons(true);
    selectable = false

    if (breakStreak) {
        setStreakElement.innerText = 0
        setStreakElement.style.background = "var(--no-streak)"
        localStorage.setItem("setStreak", setStreakElement.innerText)
    }

    deselectCells()
    ensureDeckHas(12)
    setCards()
}

function convertCardToObject(cardStr) {
    return {
        shape: cardStr[0] == "D" ? "Diamond" : cardStr[0] == "S" ? "Squiggle" : "Oval",
        color: cardStr[1] == "R" ? "Red" : cardStr[1] == "G" ? "Green" : "Purple",
        shade: cardStr[2] == "E" ? "Empty" : cardStr[2] == "S" ? "Striped" : "Full",
        card_src: `cards/${cardStr.toLowerCase()}.png`,
        number: parseInt(cardStr[3])
    }
}

function generateAltFromCardString(cardStr) {
    if (!cardStr) return "";
    const s = (cardStr + "").toString().toUpperCase();
    const m = s.match(/([DSO])([RGP])([ESF])([123])/i);
    if (!m) return "";
    const [, s1, s2, s3, num] = m;
    const shape = s1 === 'D' ? 'Diamond' : s1 === 'S' ? 'Squiggle' : 'Oval';
    const color = s2 === 'R' ? 'Red' : s2 === 'G' ? 'Green' : 'Purple';
    const shade = s3 === 'E' ? 'Empty' : s3 === 'S' ? 'Striped' : 'Filled';
    const number = parseInt(num, 10) || 1;
    const shapeWord = number === 1 ? shape : shape + 's';
    return `${number} ${shade} ${color} ${shapeWord}`;
}

function applyAltToAllCardImages(root = document) {
    const imgs = root.querySelectorAll('img[src*="cards/"]');
    imgs.forEach(img => {
        const src = (img.getAttribute('src') || '').trim();
        const filename = src.split('/').pop() || '';
        const name = filename.replace(/\.(png|jpe?g)$/i, '');
        const alt = generateAltFromCardString(name);
        if (alt) {
            img.setAttribute('alt', alt);
            img.setAttribute('aria-label', alt);
            img.title = alt;
            img.tabIndex = 0;
            img.onkeydown = (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    img.click();
                }
            };
        }
    });
}

function allSameOrAllDifferent(a, b, c) {
    return (a === b && b === c) || (a !== b && a !== c && b !== c)
}

function clickedCell(cell) {
    if (selected.length > 2 || !selectable) return;
    if (selected.includes(cell)) {
        selected.splice(selected.indexOf(cell), 1)
        getCell(cell).style.borderColor = darkMode ? "var(--dark-cell-bg)" : "var(--cell-border)";
    } else {
        selected.push(cell)
        getCell(cell).style.borderColor = "#0084ff";
    }

    if (selected.length == 3) {
        let card1 = convertCardToObject((board[selected[0]]))
        let card2 = convertCardToObject((board[selected[1]]))
        let card3 = convertCardToObject((board[selected[2]]))

        if (JSON.stringify(sets).includes(JSON.stringify(selected.slice().sort((a, b) => a - b)))) {
            if (!hintUsed && !showSetUsed) {
                setStreakElement.innerText = parseInt(setStreakElement.innerText) + 1
                if (parseInt(setStreakElement.innerText) >= 5) {
                    setStreakElement.style.background = "var(--gradient-streak)"
                }
            }

            if (!showSetUsed) {
                setsFoundElement.innerText = parseInt(setsFoundElement.innerText) + 1
            }

            ensureDeckHas(3)
            selectable = false

            setTimeout(() => {
                var newCard1 = deck.shift()
                board[selected[0]] = newCard1
                setCell(selected[0], newCard1)

                var newCard2 = deck.shift()
                board[selected[1]] = newCard2
                setCell(selected[1], newCard2)

                var newCard3 = deck.shift()
                board[selected[2]] = newCard3
                setCell(selected[2], newCard3)
                deselectCells()
                findSets()
            }, 500);

            hintUsed = false
            showSetUsed = false

            localStorage.setItem("hintUsed", `${hintUsed}`)
            localStorage.setItem("showSetUsed", `${showSetUsed}`)
            showMessage(["Great job!", "Oo, I didn't see that one!", "Nice!", "Perfect!", "How did you find that???", ":O", "SET-tacular! ha...get it?", "Fantabulous!", "Way to go!", "Keep it up!", "Lookin' good!", "Smokin'!", "You're pretty smart!", "You beat my highscore!"][Math.floor(Math.random() * 14)], "darkblue", 1000)
        } else {
            setStreakElement.innerText = 0
            setStreakElement.style.background = "#333333"

            if (!mute) {
                let alertMessage = []

                if (allSameOrAllDifferent(card1.shape, card2.shape, card3.shape) === false) {
                    if (card1.shape === card2.shape) {
                        alertMessage.push(`• 2 are ${card1.shape.toLowerCase()}s but the other is not.`)
                    } else if (card1.shape === card3.shape) {
                        alertMessage.push(`• 2 are ${card1.shape.toLowerCase()}s but the other is not.`)
                    } else {
                        alertMessage.push(`• 2 are ${card2.shape.toLowerCase()}s but the other is not.`)
                    }
                }
                if (allSameOrAllDifferent(card1.color, card2.color, card3.color) === false) {
                    if (card1.color === card2.color) {
                        alertMessage.push(`• 2 are ${card1.color.toLowerCase()} but the other is not.`)
                    } else if (card1.color === card3.color) {
                        alertMessage.push(`• 2 are ${card1.color.toLowerCase()} but the other is not.`)
                    } else {
                        alertMessage.push(`• 2 are ${card2.color.toLowerCase()} but the other is not.`)
                    }
                }
                if (allSameOrAllDifferent(card1.shade, card2.shade, card3.shade) === false) {
                    if (card1.shade === card2.shade) {
                        alertMessage.push(`• 2 are ${card1.shade.toLowerCase()} but the other is not.`)
                    } else if (card1.shade === card3.shade) {
                        alertMessage.push(`• 2 are ${card1.shade.toLowerCase()} but the other is not.`)
                    } else {
                        alertMessage.push(`• 2 are ${card2.shade.toLowerCase()} but the other is not.`)
                    }
                }
                if (allSameOrAllDifferent(card1.number, card2.number, card3.number) === false) {
                    if (card1.number === card2.number) {
                        alertMessage.push(`• 2 have ${card1.number} shape${card1.number === 1 ? "" : "s"} but the other does not.`)
                    } else if (card1.number === card3.number) {
                        alertMessage.push(`• 2 have ${card1.number} shape${card1.number === 1 ? "" : "s"} but the other does not.`)
                    } else {
                        alertMessage.push(`• 2 have ${card2.number} shape${card2.number === 1 ? "" : "s"} but the other does not.`)
                    }
                }

                showMessage(alertMessage.join("\n"), "darkred", 3000)
            }

            selected.forEach(c => {
                getCell(c).style.borderColor = "red";
                setTimeout(() => {
                    getCell(c).style.borderColor = darkMode ? "var(--dark-cell-bg)" : "var(--cell-border)";
                }, 250);
            })

            selected = []
        }

        localStorage.setItem("setStreak", setStreakElement.innerText)
        localStorage.setItem("setsFound", setsFoundElement.innerText)
    }
}

function findSets() {
    hintUsed = false
    localStorage.setItem("hintUsed", `${hintUsed}`)
    deselectCells()
    var unfilteredSets = []
    for (let i = 0; i < board.length; i++) {

        let card1 = board[i]
        for (let j = i + 1; j < board.length; j++) {

            let card2 = board[j]
            let neededCard = ""
            for (let k = 0; k < 4; k++) {

                if (card1[k] === card2[k]) {
                    neededCard += card1[k]
                } else {
                    let allOptions = k == 0 ? ["D", "S", "O"] : k == 1 ? ["R", "G", "P"] : k == 2 ? ["E", "S", "F"] : ["1", "2", "3"]
                    let option = allOptions.filter(opt => opt != card1[k] && opt != card2[k]).join("")
                    neededCard += option
                }
            }

            let neededCardIndex = board.indexOf(neededCard)
            if (neededCardIndex != -1 && neededCardIndex != i && neededCardIndex != j) {
                unfilteredSets.push([i, j, neededCardIndex].sort((a, b) => a - b))
            }
        }
    }
    const uniqueSets = new Set();
    unfilteredSets.forEach(arr => {
        uniqueSets.add(JSON.stringify(arr));
    });

    sets = Array.from(uniqueSets).map(str => JSON.parse(str));
    const sameSavedBoard = savedBoard !== null && savedBoard.length === board.length && savedBoard.every((card, index) => card === board[index])
    const canReuseShownSet = sameSavedBoard && setShowerIndex >= 0 && setShowerIndex < sets.length

    if (!canReuseShownSet) {
        setShowerIndex = Math.floor(Math.random() * sets.length)
        setHintIndex = Math.floor(Math.random() * 3)
    } else if (!(setHintIndex >= 0 && setHintIndex < 3)) {
        setHintIndex = Math.floor(Math.random() * 3)
    }

    localStorage.setItem("setShowerIndex", `${setShowerIndex}`)
    localStorage.setItem("setHintIndex", `${setHintIndex}`)

    console.log(`Found ${sets.length} sets :`, sets)
    console.log(`Only showing Set Index ${setShowerIndex}`, sets[setShowerIndex])

    if (sets.length < 1) {
        showMessage("There were no sets! I redrew for you.", "darkred", 2000)
        redrawGame(false)
    } else {
        persistGameState()
        selectable = true
        disableButtons(false);
    }
}

function revealDarkCards(cellIndexes, { stepDelay = 140, pauseDuration = 500, manageButtons = true } = {}) {
    if (!isDark()) return
    disableButtons(true);
    const spots = cellIndexes.map((cellIndex) => {
        const cell = getCell(cellIndex)
        const spotlight = cell.cloneNode(true)
        spotlight.removeAttribute("id")
        spotlight.removeAttribute("onclick")
        spotlight.removeAttribute("role")
        spotlight.removeAttribute("aria-label")
        spotlight.removeAttribute("title")
        spotlight.setAttribute("aria-hidden", "true")
        spotlight.tabIndex = -1
        Object.assign(spotlight.style, {
            position: "fixed",
            margin: "0",
            boxSizing: "border-box",
            zIndex: "10000",
            pointerEvents: "none",
            transition: "none",
            filter: "brightness(1.35)",
            boxShadow: "0 0 24px 8px rgba(255, 244, 190, 0.9)",
        })
        const rect = cell.getBoundingClientRect()
        Object.assign(spotlight.style, {
            left: `${rect.left}px`,
            top: `${rect.top}px`,
            width: `${rect.width}px`,
            height: `${rect.height}px`,
        })
        document.body.appendChild(spotlight)
        return { cell, element: spotlight }
    })

    const openDuration = 350
    const closeDuration = 350
    const openedAt = spots.map((_, index) => index * stepDelay)
    const closeAt = (spots.length - 1) * stepDelay + openDuration + pauseDuration
    const startedAt = performance.now()
    const draw = (now) => {
        const elapsed = now - startedAt
        spots.forEach(({ cell, element }, index) => {
            const rect = cell.getBoundingClientRect()
            element.style.left = `${rect.left}px`
            element.style.top = `${rect.top}px`
            element.style.width = `${rect.width}px`
            element.style.height = `${rect.height}px`

            const openProgress = Math.min(Math.max((elapsed - openedAt[index]) / openDuration, 0), 1)
            const closeProgress = Math.min(Math.max((elapsed - closeAt - index * stepDelay) / closeDuration, 0), 1)
            const easeOut = 1 - Math.pow(1 - openProgress, 3)
            const easeIn = Math.pow(1 - closeProgress, 3)
            const maxRadius = Math.hypot(rect.width, rect.height) / 1.5
            const radius = Math.max(0.1, maxRadius * easeOut * easeIn)
            const mask = `radial-gradient(circle ${radius}px at 50% 50%, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 40%, rgba(0,0,0,0) 75%)`
            element.style.mask = mask
            element.style.webkitMask = mask
        })

        if (elapsed < closeAt + (spots.length - 1) * stepDelay + closeDuration) requestAnimationFrame(draw)
        else {
            spots.forEach(({ element }) => element.remove())
            if (manageButtons) disableButtons(false);
        }
    }
    requestAnimationFrame(draw)
}

async function showSets(event) {
    disableButtons(true);

    setStreakElement.innerText = 0
    setStreakElement.style.background = "var(--no-streak)"

    hintUsed = true
    showSetUsed = true

    localStorage.setItem("hintUsed", `${hintUsed}`)
    localStorage.setItem("showSetUsed", `${showSetUsed}`)
    localStorage.setItem("setStreak", setStreakElement.innerText)

    if (sets.length > 0) {
        let i = 0;

        if (event?.shiftKey) {
            if (isDark()) {
                sets.forEach((set, index) => {
                    setTimeout(() => {
                        revealDarkCards(set, {
                            stepDelay: 100,
                            pauseDuration: 200,
                            manageButtons: index === sets.length - 1,
                        });
                    }, index * 1300);
                });
                return;
            }

            for (const set of sets) {
                setScreenDimmed(true, set);
                set.forEach((c, cardIndex) => {
                    setTimeout(() => {
                        getCell(c).style.borderColor = "green";
                    }, cardIndex * 100);
                });
                await delay(750);
                set.forEach((c) => {
                    if (!selected.includes(c)) {
                        getCell(c).style.borderColor = darkMode ? "var(--dark-cell-bg)" : "var(--cell-border)";
                    } else {
                        getCell(c).style.borderColor = "#0084ff";
                    }
                });
            }
            disableButtons(false);
            setScreenDimmed(false);
        } else {
            let setToShow = sets[setShowerIndex]
            if (!isDark()) setScreenDimmed(true, setToShow);
            revealDarkCards(setToShow)
            if (isDark()) return;

            setToShow.forEach(c => {
                const isLastCard = i === setToShow.length - 1;
                setTimeout(() => {
                    getCell(c).style.borderColor = "green";
                }, i * 100);
                setTimeout(() => {
                    if (!selected.includes(c)) {
                        getCell(c).style.borderColor = darkMode ? "var(--dark-cell-bg)" : "var(--cell-border)";
                    } else {
                        getCell(c).style.borderColor = "#0084ff";
                    }
                    if (isLastCard) {
                        disableButtons(false);
                        setScreenDimmed(false);
                    }
                }, 1500 + (i * 100));
                i++;
            })
        }
    } else {
        disableButtons(false);
        setScreenDimmed(false);
    }
}

function showHint() {
    hintUsed = true
    localStorage.setItem("hintUsed", `${hintUsed}`)
    const hintedCellIndex = sets[setShowerIndex][setHintIndex]
    if (!isDark()) setScreenDimmed(true, [hintedCellIndex]);
    revealDarkCards([hintedCellIndex])
    showMessage(`There ${sets.length !== 1 ? "are" : "is"} ${sets.length} set${sets.length !== 1 ? "s" : ""}.`, "rgb(0, 38, 255)", 2000)
    if (isDark()) return;
    getCell(hintedCellIndex).style.borderColor = "orange";
    setTimeout(() => {
        if (!selected.includes(sets[setShowerIndex][setHintIndex])) getCell(sets[setShowerIndex][setHintIndex]).style.borderColor = darkMode ? "var(--dark-cell-bg)" : "var(--cell-border)";
        else {
            getCell(sets[setShowerIndex][setHintIndex]).style.borderColor = "#0084ff";
        }
        setScreenDimmed(false);
    }, 1500);
}

function deselectCells() {
    selected.forEach(c => {
        getCell(c).style.borderColor = darkMode ? "var(--dark-cell-bg)" : "var(--cell-border)";
    })
    selected = []
}

function getCell(cell) {
    return document.getElementById(`cell${cell}`)
}

function setCell(cellIndex, cardString) {
    const cell = getCell(cellIndex)
    if (!cell) return;

    if (playerMode === 'textonly') {
        cell.style.backgroundImage = ''
        const w = cell.clientWidth || 100
        const h = cell.clientHeight || 100
        const fs = Math.max(18, Math.floor(Math.min(w, h) * 0.6))
        cell.innerText = (cardString || '').toUpperCase()
        cell.style.display = 'flex'
        cell.style.alignItems = 'center'
        cell.style.justifyContent = 'center'
        cell.style.fontWeight = '800'
        cell.style.fontSize = fs + 'px'
        cell.style.color = darkMode ? '#f0f0f0' : '#000'
        cell.style.backgroundSize = ''
        cell.style.backgroundRepeat = ''
        cell.style.backgroundPosition = ''
        const alt = generateAltFromCardString(cardString);
        if (alt) {
            cell.setAttribute('role', 'img');
            cell.setAttribute('aria-label', alt);
            cell.title = alt;
            cell.tabIndex = 0;
            cell.onkeydown = (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    clickedCell(cellIndex);
                }
            };
        }
    } else {
        cell.innerText = ''
        cell.style.backgroundImage = `url('${darkMode ? "dark" : ""}cards/${cardString.toLowerCase()}.png')`
        cell.style.backgroundSize = "contain"
        cell.style.backgroundRepeat = "no-repeat"
        cell.style.backgroundPosition = "center"
        const alt = generateAltFromCardString(cardString);
        if (alt) {
            cell.setAttribute('role', 'img');
            cell.setAttribute('aria-label', alt);
            cell.title = alt;
            cell.tabIndex = 0;
            cell.onkeydown = (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    clickedCell(cellIndex);
                }
            };
        } else {
            cell.removeAttribute('role');
            cell.removeAttribute('aria-label');
            cell.title = '';
            cell.tabIndex = -1;
            cell.onkeydown = null;
        }
    }
}

function updateTextOnlyMode(enabled) {

    const imgs = document.querySelectorAll('img[src*="cards/"]');
    imgs.forEach(img => {
        const src = (img.getAttribute('src') || '').trim();
        const m = src.match(/cards\/([^\/?#]+)\.(png|jpg|jpeg)/i);
        if (!m) return;
        const name = m[1].replace(/\s+/g, '').toUpperCase();

        let span = img.nextSibling;
        if (!(span && span.classList && span.classList.contains('textonly-replacement'))) {
            span = document.createElement('span');
            span.className = 'textonly-replacement';
            span.style.display = 'none';
            span.style.fontFamily = "'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
            span.style.fontWeight = '700';
            span.style.marginLeft = '6px';
            span.style.marginRight = '6px';
            span.style.boxSizing = 'border-box';
            img.parentNode.insertBefore(span, img.nextSibling);
        }

        span.innerText = name;
        span.style.color = darkMode ? '#f0f0f0' : '#000';
        const computed = window.getComputedStyle(img);

        const imgWidth = img.clientWidth || parseInt(computed.width) || 60;
        const imgHeight = img.clientHeight || parseInt(computed.height) || 60;

        const inAttributeBox = !!img.closest('.attribute-box');
        const multiplier = inAttributeBox ? 0.35 : 0.45;
        const fontSizePx = Math.max(10, Math.floor(Math.min(imgWidth, imgHeight) * multiplier));

        span.style.width = imgWidth + 'px';
        span.style.height = imgHeight + 'px';
        span.style.display = enabled ? 'inline-flex' : 'none';
        span.style.alignItems = 'center';
        span.style.justifyContent = 'center';
        span.style.fontSize = fontSizePx + 'px';
        const borderVal = computed.getPropertyValue('border') || (computed.getPropertyValue('border-top') || '2px solid #888');
        span.style.border = borderVal;
        span.style.borderRadius = computed.getPropertyValue('border-radius') || '8px';
        span.style.background = computed.getPropertyValue('background-color') || 'transparent';

        img.style.display = enabled ? 'none' : '';
        if (!enabled) span.style.display = 'none';
    });
    try {
        const popup = document.getElementById('popupContent');
        if (popup) {
            const attrList = popup.querySelector('#attribute-list');
            if (attrList) {
                if (enabled) {
                    if (!attrList.dataset.orig) attrList.dataset.orig = attrList.innerHTML;
                    attrList.innerHTML = `
                        <li><strong>First letter:</strong> D, S, or O</li>
                        <li><strong>Second letter:</strong> R, G, or P</li>
                        <li><strong>Third letter:</strong> E, S, or F</li>
                        <li><strong>Number:</strong> 1, 2, or 3</li>
                    `;
                } else {
                    if (attrList.dataset.orig) {
                        attrList.innerHTML = attrList.dataset.orig;
                        delete attrList.dataset.orig;
                    }
                }
            }
            const replacements = [
                { id: 'rules-objective', text: 'To play, pick any 3 cards and check each of the 4 characters one by one. For every single attribute represented by a character, that attribute across the 3 cards must be either all the same (ex. all the same number) or all different (ex. 1, 2, and 3).<br><br>If 2 cards match in one attribute and other other does not, then those 3 cards are not a Set.' },
                { id: 'rules-each-card', text: 'Each card has 4 characters:' },
                { id: 'rules-these-cards', text: 'These cards have all different letters and numbers.' },
                { id: 'rules-color-sentence', text: 'The second letter is the same and all of the other letters and numbers are different.' },
                { id: 'rules-shape-sentence', text: 'The number on each card is different and all of the letters are the same.' },
                { id: 'rules-not-set', text: 'But this is not a set! Although most characters are different, the last 2 have the same 3rd letter "E" but the first one is F.' },
                { id: 'rules-note', text: '<strong>Note:</strong> You will never see the exact same card on the board at once. Therefore, all 4 characters cannot be the same with another card.' },
                { id: 'rules-board-tip', text: 'Try to use the board to your advantage. For example, if the entire board only has 1 or 2 of the same letter or number, then any sets on the board must have that attribute be the same.' }
            ];

            replacements.forEach(r => {
                const el = popup.querySelector('#' + r.id);
                if (!el) return;
                if (enabled) {
                    if (!el.dataset.orig) el.dataset.orig = el.innerHTML;
                    el.innerHTML = r.text;
                } else {
                    if (el.dataset.orig) {
                        el.innerHTML = el.dataset.orig;
                        delete el.dataset.orig;
                    }
                }
            });
        }
    } catch (e) {

    }
    requestAnimationFrame(() => adjustTextOnlySizes());
    for (let i = 0; i < 12; i++) {
        const cell = getCell(i);
        if (!cell) continue;
        if (enabled) {
            cell.style.backgroundImage = '';
            const w = cell.clientWidth || 100;
            const h = cell.clientHeight || 100;

            const fs = Math.max(18, Math.floor(Math.min(w, h) * 0.6));
            cell.innerText = (board[i] || '').toUpperCase();
            cell.style.display = 'flex';
            cell.style.alignItems = 'center';
            cell.style.justifyContent = 'center';
            cell.style.fontWeight = '800';
            cell.style.fontSize = fs + 'px';
            cell.style.color = darkMode ? '#f0f0f0' : '#000';
        } else {

            cell.innerText = '';
            if (board[i]) setCell(i, board[i]);
            else {
                cell.innerText = '';
            }
        }
    }
}
function adjustTextOnlySizes() {

    if (adjustTextOnlySizes._pending) return;
    adjustTextOnlySizes._pending = true;
    requestAnimationFrame(() => {
        adjustTextOnlySizes._pending = false;
        const spans = document.querySelectorAll('.textonly-replacement');
        spans.forEach(span => {
            const rect = span.getBoundingClientRect();
            const w = rect.width || span.clientWidth || 60;
            const h = rect.height || span.clientHeight || 60;
            const inAttributeBox = !!span.closest('.attribute-box');
            const multiplier = inAttributeBox ? 0.35 : 0.45;
            const fs = Math.max(10, Math.floor(Math.min(w, h) * multiplier));
            span.style.fontSize = fs + 'px';
        });
        for (let i = 0; i < 12; i++) {
            const cell = getCell(i);
            if (!cell) continue;
            if (playerMode === 'textonly') {
                const rect = cell.getBoundingClientRect();
                const w = rect.width || cell.clientWidth || 100;
                const h = rect.height || cell.clientHeight || 100;
                const fs = Math.max(14, Math.floor(Math.min(w, h) * 0.6));
                cell.style.fontSize = fs + 'px';
                cell.style.fontWeight = '800';
            }
        }
    });
}
window.addEventListener('resize', () => {
    if (playerMode === 'textonly') adjustTextOnlySizes();
});

function showMessage(message, color, duration, redo = false) {
    if (mute) {
        messageQueue = [];
        return;
    }

    if (!redo) {

        const isDuplicate = messageQueue.some((obj) => obj.message === message);
        if (isDuplicate) return;
        messageQueue.push({ message: message, color: color, duration: duration });
    }

    if (messageQueue.length === 1 || redo) {
        let messageObj = messageQueue[0];
        document.getElementById("output").style.backgroundColor = messageObj.color;
        document.getElementById("output").style.opacity = 1;
        document.getElementById("output").innerText = messageObj.message;
        setTimeout(() => {
            document.getElementById("output").style.pointerEvents = "auto";
        }, 250);
        const output = document.getElementById("output");
        output.onclick = () => {
            clearTimeout(fadeOutTimeout);
            fadeOutMessage();
        };

        let fadeOutTimeout = setTimeout(() => {
            fadeOutMessage();
        }, messageObj.duration);
    }
}

function fadeOutMessage() {
    const output = document.getElementById("output");
    output.style.opacity = 0;
    output.style.pointerEvents = "none";
    setTimeout(() => {
        messageQueue.shift();
        if (messageQueue.length > 0) {
            output.style.opacity = 1;
            let messageObj = messageQueue[0];
            output.style.backgroundColor = messageObj.color;
            output.innerText = messageObj.message;
            let fadeOutTimeout = setTimeout(() => {
                fadeOutMessage();
            }, messageObj.duration);
            output.onclick = () => {
                clearTimeout(fadeOutTimeout);
                fadeOutMessage();
            };
        }
    }, 250);
}

async function showRules() {
    showPopup(`
<!DOCTYPE html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        body {
            font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            color: #f0f0f0;
            line-height: 1.6;
            padding: 1rem;
            overflow-y: auto;
            scrollbar-width: none;
            -ms-overflow-style: none;
        }

        body::-webkit-scrollbar {
            display: none;
        }

        h1 {
            text-align: center;
            font-size: 2.2rem;
            margin-bottom: 0.2rem;
            color: #f0f0f0;
            text-shadow: 1px 1px 2px #000;
        }

        h2 {
            margin-top: 1.5rem;
            color: #f0f0f0;
            border-bottom: 2px solid #555;
            padding-bottom: 0.3rem;
        }

        p,
        span,
        li {
            color: #f0f0f0;
            font-size: 1rem;
        }

        .mode-selector {
            display: flex;
            gap: 0.5rem;
            margin: 0.5rem 0;
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
            flex-wrap: nowrap;
            padding: 0.25rem 0.5rem;
        }

        .mode-selector .mode-option {
            padding: 0.5rem 1rem;
            font-size: 1rem;
            background: #202020ff;
            color: white;
            border: none;
            border-radius: 3px;
            box-shadow: 0 8px 24px rgba(2, 6, 23, 0.2);
            cursor: pointer;
            flex: 0 0 auto;
            white-space: nowrap;
        }

        .mode-selector .mode-option.selected {
            background: #cececeff;
            color: #000;
        }

        .button-list {
            list-style: none;
            padding: 0;
            margin: 0;

            display: grid;
            grid-template-columns: auto 1fr;

            row-gap: 0.6rem;
            column-gap: 0.6rem;
            align-items: center;
        }

        .button-list li {
            display: contents;

        }

        .button-list button,
        .button-list .set-streak,
        .button-list .sets-found {
            justify-self: center;
        }

        .button-list span {
            line-height: 1.3;
            min-width: 0;
        }

        .attribute-box {
            display: flex;
            align-items: center;
            gap: 0.6rem;
            margin: 0.5rem 0;
            flex-wrap: wrap;
        }

        .attribute-box img {
            width: 60px;
            height: auto;
            border: 2px solid #888;
            border-radius: 8px;
        }

        .example-set {
            display: flex;
            justify-content: center;
            gap: 0.8rem;
            margin: 0.8rem 0 1.2rem 0;
            flex-wrap: wrap;
        }

        .example-set img {
            width: 80px;
            height: auto;
            border: 2px solid #008800;
            border-radius: 4px;
        }

        .tip-box {
            background-color: #ffeecf;
            border-left: 6px solid #cc8800;
            padding: 0.6rem 1rem;
            margin: 1rem 0;
            border-radius: 8px;
        }

        .popup-toggle-container {
            display: flex;
            justify-content: center;
            margin: 1rem 0;
        }

        .popup-toggle {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            font-size: 0.9rem;
            user-select: none;
        }

        .popup-toggle input {
            display: none;
        }

        .popup-toggle .slider {
            width: 42px;
            height: 22px;
            background-color: #777;
            border-radius: 999px;
            position: relative;
            cursor: pointer;
            transition: background-color 0.2s ease;
        }

        .popup-toggle .slider::before {
            content: "";
            position: absolute;
            width: 18px;
            height: 18px;
            top: 2px;
            left: 2px;
            background-color: white;
            border-radius: 50%;
            transition: transform 0.2s ease;
        }

        .popup-toggle input:checked+.slider {
            background-color: #4ade80;
        }

        .popup-toggle input:checked+.slider::before {
            transform: translateX(20px);
        }

        .toggle-label {
            opacity: 0.85;
        }
    </style>
    <script>
        document.addEventListener("DOMContentLoaded", () => {
            const checkbox = document.getElementById("showStats");

            if (!checkbox) return;

            const saved = localStorage.getItem("showStats");
            checkbox.checked = saved === "true";

            checkbox.addEventListener("change", () => {
                localStorage.setItem("showStats", checkbox.checked);
            });

            console.log("ShowStats loaded:", checkbox.checked);
        });
    </script>

</head>

<body>
    <h1>OFFSET</h1>
    <p style="font-size: 1rem; text-align: center; margin-bottom: 0;">Made by <strong>Jgouken</strong> &
        <strong>LeenyRGB</strong>
    </p>
    <p style="font-size: 1rem; text-align: center; margin: 0;">An unofficial remake of "Set" by Marsha Falco</p>
    <p style="font-size: 1rem; text-align: center; margin-top: 0;">Unaffiliated with Set Enterprises, Inc.</p>
    <div>
        <div class="mode-selector" id="mode-selector">
            <button class="mode-option" type="button" title="The way Set intended." data-mode="classic">Classic</button>
            <button class="mode-option" type="button" title="Hey! Who turned out the lights?" data-mode="truedark">Dark</button>
            <button class="mode-option" type="button" title="Must've been the wind." data-mode="decay">Decay</button>
            <button class="mode-option" type="button" title="Hey! Who turned ou..." data-mode="darkdecay">Dark Decay</button>
            <button class="mode-option" type="button" title="My images wont load!" data-mode="textonly">Text Only</button>
        </div>
        <div class="popup-toggle-container">
            <label class="popup-toggle">
                <input type="checkbox" id="showStats" checked>
                <span class="slider"></span>
                <span class="toggle-label">Show Counters</span>
            </label>
        </div>
    <p id="rules-objective">To play, pick any 3 cards and check each of the 4 attributes one by one. For every single attribute, that attribute across the 3 cards must be either all the same (ex. all the same color) or all different (ex. red, green, and purple).<br><br>If 2 cards match in one attribute and other other does not, then those 3 cards are not a Set.</p>
    <p id="rules-each-card">Each card has 4 attributes:</p>
    <ul id="attribute-list">
        <li><strong>Shape:</strong> Diamond, Squiggle, or Oval</li>
        <li><strong>Color:</strong> Red, Green, or Purple</li>
        <li><strong>Fill:</strong> Empty, Striped, or Filled</li>
        <li><strong>Number:</strong> 1, 2, or 3 shapes</li>
    </ul>

    <div class="attribute-box" style="justify-content: center;">
        <img class="interactive-example" src="${darkMode ? " dark" : ""}cards/dre1.png" alt="${generateAltFromCardString('dre1')}">
        <img class="interactive-example" src="${darkMode ? " dark" : ""}cards/sps3.png" alt="${generateAltFromCardString('sps3')}">
        <img class="interactive-example" src="${darkMode ? " dark" : ""}cards/oge2.png" alt="${generateAltFromCardString('oge2')}">
        <img class="interactive-example" src="${darkMode ? " dark" : ""}cards/ore2.png" alt="${generateAltFromCardString('ore2')}">
        <img class="interactive-example" src="${darkMode ? " dark" : ""}cards/dgf1.png" alt="${generateAltFromCardString('dgf1')}">
        <img class="interactive-example" src="${darkMode ? " dark" : ""}cards/sgf3.png" alt="${generateAltFromCardString('sgf3')}">
    </div>
    <p style="font-size: 15px; color: #929292ff; text-align: center;">Can you find the set?</p>

    <h2>Examples of Sets</h2>
    <p>The challenge of the game is that sets can look very different from each other. Remember: <strong>EACH</strong>
        attribute needs to be either all the same or all different.</p>
    <p id="rules-these-cards">These cards are different in all 4 attributes.</p>
    <div class="example-set">
        <img src="${darkMode ? " dark" : ""}cards/ors3.png" alt="${generateAltFromCardString('ors3')}">
        <img src="${darkMode ? " dark" : ""}cards/dgf1.png" alt="${generateAltFromCardString('dgf1')}">
        <img src="${darkMode ? " dark" : ""}cards/spe2.png" alt="${generateAltFromCardString('spe2')}">
    </div>
    <p id="rules-color-sentence">The 'color' attribute is the same, and all of the other 3 attributes are different.</p>
    <div class="example-set">
        <img src="${darkMode ? " dark" : ""}cards/drs1.png" alt="${generateAltFromCardString('drs1')}">
        <img src="${darkMode ? " dark" : ""}cards/srf2.png" alt="${generateAltFromCardString('srf2')}">
        <img src="${darkMode ? " dark" : ""}cards/ore3.png" alt="${generateAltFromCardString('ore3')}">
    </div>
    <p id="rules-color-sentence">2 of the attributes are the same, and the other 2 attributes are different.</p>
    <div class="example-set">
        <img src="${darkMode ? " dark" : ""}cards/drs1.png" alt="${generateAltFromCardString('drs1')}">
        <img src="${darkMode ? " dark" : ""}cards/dgf1.png" alt="${generateAltFromCardString('dgf1')}">
        <img src="${darkMode ? " dark" : ""}cards/dpe1.png" alt="${generateAltFromCardString('dpe1')}">
    </div>
    <p id="rules-shape-sentence">3 attributes are the same, and the other one is different.</p>
    <div class="example-set">
        <img src="${darkMode ? " dark" : ""}cards/spf1.png" alt="${generateAltFromCardString('spf1')}">
        <img src="${darkMode ? " dark" : ""}cards/spf2.png" alt="${generateAltFromCardString('spf2')}">
        <img src="${darkMode ? " dark" : ""}cards/spf3.png" alt="${generateAltFromCardString('spf3')}">
    </div>
    <p id="rules-not-set">But this is not a set! Although most attributes are different, the last 2 have the same filling (empty) but the first one is full.</p>
    <div class="example-set">
        <img style="border: 2px solid #ff0000ff;" src="${darkMode ? " dark" : ""}cards/orf1.png" alt="${generateAltFromCardString('orf1')}">
        <img style="border: 2px solid #ff0000ff;" src="${darkMode ? " dark" : ""}cards/dge2.png"
            alt="${generateAltFromCardString('dge2')}">
        <img style="border: 2px solid #ff0000ff;" src="${darkMode ? " dark" : ""}cards/spe3.png"
            alt="${generateAltFromCardString('spe3')}">
    </div>
    <p id="rules-not-set">This is also not a set.</p>
    <div class="example-set">
        <img style="border: 2px solid #ff0000ff;" src="${darkMode ? " dark" : ""}cards/sre1.png" alt="${generateAltFromCardString('sre1')}">
        <img style="border: 2px solid #ff0000ff;" src="${darkMode ? " dark" : ""}cards/sge2.png"
            alt="${generateAltFromCardString('sge2')}">
        <img style="border: 2px solid #ff0000ff;" src="${darkMode ? " dark" : ""}cards/sre3.png"
            alt="${generateAltFromCardString('sre3')}">
    </div>

    <p>This version of the game will always check for at least 1 set on the board and will
        automatically redraw if there isn't one.</p>

    <div class="tip-box" id="rules-note">
        <strong>Note:</strong> You will never see the exact same card on the board at once. Therefore, all 4 attributes
        cannot be the same with another card.
    </div>

    <h2>Buttons</h2>
    <ul class="button-list">
        <li>
            <span class="set-streak" id="setStreak">0</span>
            <span>On the left of the screen, the Streak counter. Counts the amount of unassisted sets you find in a row.</span>
        </li>
        <li>
            <button class="topbutton redraw" title="Draws new cards on the board. This will reset your streak.">Redraw</button>
            <span>(Assist) Draws new cards on the board. This will reset your streak.</span>
        </li>
        <li>
            <button class="topbutton find-set" title="Shows you a Set. This will reset your streak.">Solve</button>
            <span>(Assist) Reveal one of the current sets for you. This will reset your streak.</span>
        </li>
        <li>
            <button class="topbutton show-hint"
                title="Show a card that has a SET. Your streak cannot go up after using this.">Hint</button>
            <span>(Assist) Reveals a card from one of the sets on the board. This does not reset your streak, but prevents it from increasing on the next set you find.</span>
        </li>
        <li>
            <button class="topbutton darkmode" id="darkmode" title="Toggle Dark/Light Mode"><i
                    class="fa fa-moon"></i></button>
            <span>Toggles dark or light mode.</span>
        </li>
        <li>
            <button class="topbutton mutemode" id="mute" title="Mute Popups"><i class="fa fa-bell"></i></button>
            <span>Mutes the mini popups that appear.</span>
        </li>
        <li>
            <button class="topbutton showrules" id="rules" title="Show The Rules"><i
                    class="fa fa-question"></i></button>
            <span>Opens this popup.</span>
        </li>
        <li>
            <span class="sets-found" id="setsFound">0</span>
            <span>On the right of the screen, the Sets counter. Counts the total amount of unassisted sets found ever.</span>
        </li>
    </ul>
    <div class="tip-box">
        <strong>Note:</strong> Clearing your "browsing data" or "cookies and other site data" resets the counters and dark mode settings.
    </div>
    <div class="tip-box">
        <strong>Tip:</strong> You can click on the mini popups to dismiss them immediately.
    </div>
    <h2>Tips & Tricks</h2>
    <p>You can unselect cards by clicking on them again.<p>
    <p>There are no timers or time limits. Take your time.<p>
    <p>Whenever you pick 2 cards, there is only 1 other possible card that can complete the set.<p>
    <p id="rules-board-tip">Try to use the board to your advantage. For example, if the entire board only has 1 or 2 colors, then any sets on the board must have the color be the same.</p>
</body>

</html>`)

    setTimeout(() => {
        const checkbox = document.getElementById("showStats");
        if (checkbox) {
            checkbox.checked = localStorage.getItem("showStats") === "true";

            checkbox.onchange = () => {
                localStorage.setItem("showStats", checkbox.checked);
                updateStatsVisibility();
            };
        }

        const modeContainer = document.getElementById("mode-selector");
        if (modeContainer) {
            const buttons = modeContainer.querySelectorAll(".mode-option");
            playerMode = localStorage.getItem("mode") || "classic";

            buttons.forEach(b => {
                if (b.dataset.mode === playerMode) b.classList.add("selected");
                b.addEventListener("click", () => {
                    buttons.forEach(x => x.classList.remove("selected"));
                    b.classList.add("selected");
                    changeMode(b.dataset.mode);
                });
            });
        }

        updateTextOnlyMode(playerMode === 'textonly');
        applyAltToAllCardImages();

        (function setupExampleClicks() {
            const popup = document.getElementById('popupContent');
            if (!popup) return;

            const targetCards = new Set(['sps3', 'ore2', 'dgf1']);
            const selectedExample = new Set();

            function resetAll() {
                selectedExample.clear();
                const imgs = popup.querySelectorAll('img.interactive-example');
                imgs.forEach(img => {
                    img.style.border = '2px solid #888';
                });
            }
            const imgs = popup.querySelectorAll('img.interactive-example');
            imgs.forEach(img => {
                img.style.cursor = 'pointer';
                img.style.transition = 'border 120ms ease';
                img.addEventListener('click', (e) => {
                    const src = (img.getAttribute('src') || '').trim();
                    const filename = src.split('/').pop() || '';
                    const name = filename.replace('.png', '').replace('.jpg', '');

                    if (!targetCards.has(name)) {

                        resetAll();
                        img.style.border = '4px solid red';
                        setTimeout(() => {
                            img.style.border = '2px solid #888';
                        }, 300);
                        return;
                    }
                    if (selectedExample.has(name)) {

                        selectedExample.delete(name);
                        img.style.border = '2px solid #888';
                        return;
                    }
                    selectedExample.add(name);
                    img.style.border = '4px solid #0084ff';

                    if (selectedExample.size === targetCards.size) {

                        imgs.forEach(i => {
                            const f = (i.getAttribute('src') || '').trim().split('/').pop() || '';
                            const n = f.replace('.png', '').replace('.jpg', '');
                            if (targetCards.has(n)) i.style.border = '4px solid green';
                        });

                        setTimeout(() => {
                            resetAll();
                        }, 600);
                    }
                });
            });
        })();
    }, 0);
}

function showPopup(contentHTML) {
    document.getElementById("popupContent").innerHTML = contentHTML;
    document.getElementById("popupOverlay").style.display = "flex";
}

function closePopup() {
    document.getElementById("popupOverlay").style.display = "none";
}

function disableButtons(disabled) {
    const disableAllButtons = [document.getElementById('redraw'), document.getElementById('solve'), document.getElementById('darkmode'), document.getElementById('hint')]

    disableAllButtons.forEach((b) => {
        b.disabled = disabled;
        b.style.cursor = disabled ? 'not-allowed' : 'pointer';
    })
}

function setupSolveLongPress() {
    const solveButton = document.getElementById("solve")
    let holdTimer = null
    let longPressTriggered = false

    const clearHoldTimer = () => {
        if (holdTimer !== null) {
            clearTimeout(holdTimer)
            holdTimer = null
        }
    }

    solveButton.addEventListener("pointerdown", (event) => {
        if (event.button !== 0 || solveButton.disabled) return
        clearHoldTimer()
        longPressTriggered = false
        holdTimer = setTimeout(() => {
            holdTimer = null
            longPressTriggered = true
            showSets({ shiftKey: true })
        }, 650)
    })

    solveButton.addEventListener("pointerup", clearHoldTimer)
    solveButton.addEventListener("pointerleave", clearHoldTimer)
    solveButton.addEventListener("pointercancel", clearHoldTimer)
    solveButton.addEventListener("contextmenu", (event) => event.preventDefault())
    solveButton.addEventListener("dragstart", (event) => event.preventDefault())
    solveButton.addEventListener("click", (event) => {
        if (!longPressTriggered) return
        event.preventDefault()
        event.stopImmediatePropagation()
        longPressTriggered = false
    }, true)

    document.addEventListener("pointerup", () => {
        clearHoldTimer()
        if (longPressTriggered) setTimeout(() => { longPressTriggered = false }, 0)
    })
    document.addEventListener("pointercancel", () => {
        clearHoldTimer()
        longPressTriggered = false
    })
}

let assistanceOverlay = null;
let assistanceMask = null;
let assistanceCutouts = [];
let assistanceOverlayRemovalTimer = null;

function setScreenDimmed(dimmed, highlightedCellIndexes = []) {
    if (dimmed && highlightedCellIndexes !== null) {
        const cellIndexes = Array.isArray(highlightedCellIndexes) ? highlightedCellIndexes : [highlightedCellIndexes];
        const rects = cellIndexes
            .map((cellIndex) => getCell(cellIndex)?.getBoundingClientRect())
            .filter((rect) => rect !== undefined);
        if (rects.length > 0) {
            let isNewOverlay = false;
            if (!assistanceOverlay) {
                isNewOverlay = true;
                const svgNamespace = "http://www.w3.org/2000/svg";
                assistanceOverlay = document.createElementNS(svgNamespace, "svg");
                assistanceOverlay.classList.add("assistance-overlay");
                assistanceOverlay.setAttribute("aria-hidden", "true");
                Object.assign(assistanceOverlay.style, {
                    position: "fixed",
                    inset: "0",
                    width: "100vw",
                    height: "100vh",
                    zIndex: "20",
                    pointerEvents: "none",
                });

                assistanceMask = document.createElementNS(svgNamespace, "mask");
                assistanceMask.setAttribute("id", "assistance-overlay-mask");
                assistanceMask.setAttribute("maskUnits", "userSpaceOnUse");
                assistanceMask.setAttribute("x", "0");
                assistanceMask.setAttribute("y", "0");
                assistanceMask.setAttribute("width", "100%");
                assistanceMask.setAttribute("height", "100%");

                const maskBackground = document.createElementNS(svgNamespace, "rect");
                maskBackground.setAttribute("width", "100%");
                maskBackground.setAttribute("height", "100%");
                maskBackground.setAttribute("fill", "white");
                assistanceMask.appendChild(maskBackground);

                const definitions = document.createElementNS(svgNamespace, "defs");
                definitions.appendChild(assistanceMask);
                assistanceOverlay.appendChild(definitions);
                const overlayShape = document.createElementNS(svgNamespace, "rect");
                overlayShape.setAttribute("width", "100%");
                overlayShape.setAttribute("height", "100%");
                overlayShape.setAttribute("fill", "rgba(0, 0, 0, 0.6)");
                overlayShape.setAttribute("mask", "url(#assistance-overlay-mask)");
                assistanceOverlay.appendChild(overlayShape);
                document.body.appendChild(assistanceOverlay);
            }

            clearTimeout(assistanceOverlayRemovalTimer);
            if (isNewOverlay) {
                const overlayToShow = assistanceOverlay;
                requestAnimationFrame(() => {
                    if (assistanceOverlay === overlayToShow && document.body.classList.contains("assistance-active")) {
                        overlayToShow.classList.add("is-visible");
                    }
                });
            } else {
                assistanceOverlay.classList.add("is-visible");
            }
            const overlayRect = assistanceOverlay.getBoundingClientRect();
            assistanceOverlay.setAttribute("viewBox", `0 0 ${overlayRect.width} ${overlayRect.height}`);
            assistanceOverlay.setAttribute("preserveAspectRatio", "none");
            rects.forEach((rect, index) => {
                let cutout = assistanceCutouts[index];
                if (!cutout) {
                    cutout = document.createElementNS("http://www.w3.org/2000/svg", "rect");
                    cutout.setAttribute("fill", "black");
                    cutout.setAttribute("rx", "6");
                    cutout.setAttribute("ry", "6");
                    cutout.style.transition = "x 180ms ease, y 180ms ease, width 180ms ease, height 180ms ease";
                    assistanceMask.appendChild(cutout);
                    assistanceCutouts.push(cutout);
                }
                cutout.setAttribute("x", `${rect.left - overlayRect.left}`);
                cutout.setAttribute("y", `${rect.top - overlayRect.top}`);
                cutout.setAttribute("width", `${rect.width}`);
                cutout.setAttribute("height", `${rect.height}`);
            });
            assistanceCutouts.slice(rects.length).forEach((cutout) => {
                cutout.setAttribute("width", "0");
                cutout.setAttribute("height", "0");
            });
        }
    } else if (!dimmed) {
        const overlayToRemove = assistanceOverlay;
        overlayToRemove?.classList.remove("is-visible");
        clearTimeout(assistanceOverlayRemovalTimer);
        assistanceOverlayRemovalTimer = setTimeout(() => {
            overlayToRemove?.remove();
            if (assistanceOverlay === overlayToRemove) {
                assistanceOverlay = null;
                assistanceMask = null;
                assistanceCutouts = [];
            }
        }, 200);
    }
    document.body.classList.toggle("assistance-active", dimmed);
}

function updateStatsVisibility() {
    const streaks = document.getElementById("streaks");
    if (!streaks) return console.error("Streaks doesn't exist!");

    const showStats = localStorage.getItem("showStats") === "true";
    streaks.style.display = showStats ? "flex" : "none"
}

let __trueDarkOverlay = null;
let __trueDarkPointerHandler = null;
let __trueDarkPointerDownHandler = null;

function createTrueDarkOverlay() {
    if (__trueDarkOverlay) return;

    const overlay = document.createElement('div');
    overlay.id = 'trueDarkOverlay';
    Object.assign(overlay.style, {
        position: 'fixed',
        left: '0',
        top: '0',
        width: '100%',
        height: '100%',
        background: '#000',
        pointerEvents: 'none',
        zIndex: '25',
    });

    document.body.appendChild(overlay);
    __trueDarkOverlay = overlay;
    const setMaskAt = (clientX, clientY) => {
        const x = clientX + 'px';
        const y = clientY + 'px';
        const mask = `radial-gradient(circle 140px at ${x} ${y}, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 40%, rgba(0,0,0,1) 75%)`;
        overlay.style.mask = mask;
        overlay.style.webkitMask = mask;
    };

    __trueDarkPointerHandler = (e) => {
        let clientX = e.clientX;
        let clientY = e.clientY;

        if ((typeof clientX === 'undefined' || typeof clientY === 'undefined') && e.touches && e.touches[0]) {
            clientX = e.touches[0].clientX;
            clientY = e.touches[0].clientY;
        }
        if (typeof clientX === 'undefined' || typeof clientY === 'undefined') return;
        setMaskAt(clientX, clientY);
    };

    __trueDarkPointerDownHandler = (e) => {

        let clientX = e.clientX;
        let clientY = e.clientY;
        if ((typeof clientX === 'undefined' || typeof clientY === 'undefined') && e.touches && e.touches[0]) {
            clientX = e.touches[0].clientX;
            clientY = e.touches[0].clientY;
        }
        if (typeof clientX === 'undefined' || typeof clientY === 'undefined') return;
        setMaskAt(clientX, clientY);
    };
    document.addEventListener('pointermove', __trueDarkPointerHandler);

    document.addEventListener('touchmove', __trueDarkPointerHandler, { passive: true });
    document.addEventListener('pointerdown', __trueDarkPointerDownHandler);
    document.addEventListener('touchstart', __trueDarkPointerDownHandler, { passive: true });
    document.addEventListener('click', __trueDarkPointerDownHandler);
}

function destroyTrueDarkOverlay() {
    if (!__trueDarkOverlay) return;
    document.removeEventListener('pointermove', __trueDarkPointerHandler);
    document.removeEventListener('touchmove', __trueDarkPointerHandler);
    document.removeEventListener('pointerdown', __trueDarkPointerDownHandler);
    document.removeEventListener('touchstart', __trueDarkPointerDownHandler);
    document.removeEventListener('click', __trueDarkPointerDownHandler);
    __trueDarkPointerHandler = null;
    __trueDarkPointerDownHandler = null;
    __trueDarkOverlay.remove();
    __trueDarkOverlay = null;
}

function changeMode(mode) {
    localStorage.setItem("mode", mode);
    playerMode = mode;

    switch (mode) {
        case "classic":
            destroyTrueDarkOverlay();
            break;
        case "truedark":
            createTrueDarkOverlay();
            break;
        case "decay":
            destroyTrueDarkOverlay();
            break;
        case "darkdecay":
            createTrueDarkOverlay();
            break;
        case "textonly":
            destroyTrueDarkOverlay();
            break;
        default:
            destroyTrueDarkOverlay();
    }
    document.querySelectorAll(".mode-option").forEach(b => {
        if (b.dataset.mode === mode) b.classList.add("selected");
        else b.classList.remove("selected");
    });

    updateTextOnlyMode(mode === 'textonly');
}

setupSolveLongPress()
startup()
applyAltToAllCardImages()