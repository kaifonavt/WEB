$(document).ready(function () {
    const QUIZ_JSON_URL = "./quiz.json";
    const BEST_SCORE_KEY = "multiverse_quiz_best";
    const CUSTOM_TERMS_KEY = "multiverse_custom_terms";

    const defaultGlossaryTerms = [
        {
            title: "Single Issue",
            definition: "A single comic book periodical, usually 20–32 pages long, released monthly."
        },
        {
            title: "Trade Paperback (TPB)",
            definition: "A paperback collection compiling several single issues into one complete story arc."
        },
        {
            title: "Run",
            definition: "A series of consecutive issues created by the same writer or artistic team."
        },
        {
            title: "Crossover",
            definition: "A major event where characters or teams from different comic series meet in one story."
        },
        {
            title: "Omnibus",
            definition: "An oversized hardcover volume collecting dozens of issues from a landmark creative run."
        },
        {
            title: "Continuity (Canon)",
            definition: "The shared timeline of past events that shapes ongoing stories within a comic universe."
        }
    ];

    let quizData = [];
    let currentIndex = 0;
    let score = 0;
    let answeredCount = 0;
    let isAnswered = false;

    function loadBestScore() {
        try {
            const raw = localStorage.getItem(BEST_SCORE_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    }

    function updateBestBadge() {
        const best = loadBestScore();
        const $badge = $("#quiz-best-badge");
        const $clearBtn = $("#quiz-clear-best");
        if (best && typeof best.score === "number") {
            $badge.text(`Best: ${best.score}/${best.total} (${best.rank})`);
            $clearBtn.removeClass("d-none");
        } else {
            $badge.text("Best Score: None yet");
            $clearBtn.addClass("d-none");
        }
    }

    $("#quiz-clear-best").on("click", function () {
        localStorage.removeItem(BEST_SCORE_KEY);
        updateBestBadge();
    });

    updateBestBadge();

    $.getJSON(QUIZ_JSON_URL)
        .done(function (data) {
            if (!Array.isArray(data) || data.length === 0) {
                $("#quiz-status")
                    .removeClass("d-none alert-info")
                    .addClass("alert alert-warning")
                    .text("No quiz questions found.");
                return;
            }

            quizData = data;
            $("#quiz-status").addClass("d-none");
            $("#quiz-counter, #quiz-card").removeClass("d-none");
            $("#quiz-total-score").text(quizData.length);

            renderQuestion(false);
        })
        .fail(function () {
            $("#quiz-status")
                .removeClass("d-none alert-info")
                .addClass("alert alert-danger")
                .text("Failed to load quiz data. Make sure you are running on a local server (e.g., Live Server or GitHub Pages).");
        });

    function updateAccuracy() {
        const pct = answeredCount === 0 ? 0 : Math.round((score / answeredCount) * 100);
        $("#quiz-accuracy").text(`${pct}%`);
    }

    function renderQuestion(animateTransition = true) {
        isAnswered = false;
        const current = quizData[currentIndex];
        const total = quizData.length;

        $("#quiz-counter").text(`${currentIndex + 1} / ${total}`);
        const progressPercent = Math.round((currentIndex / total) * 100);
        $("#quiz-progress").css("width", `${progressPercent}%`).attr("aria-valuenow", progressPercent);

        const populateDOM = function () {
            $("#quiz-universe").text(current.universe);
            $("#quiz-question").text(current.question);

            $("#quiz-feedback").stop(true, true).hide().addClass("d-none").removeClass("alert-success alert-danger");
            $("#quiz-next-btn")
                .prop("disabled", true)
                .text(currentIndex === total - 1 ? "Finish Quiz" : "Next Question");

            const $optionsContainer = $("#quiz-options").empty();
            current.options.forEach((optionText, index) => {
                const $btn = $("<button>")
                    .attr("type", "button")
                    .addClass("btn btn-outline-secondary text-start fw-semibold py-2 px-3 quiz-option")
                    .attr("data-index", index)
                    .text(optionText);
                $optionsContainer.append($btn);
            });
        };

        if (animateTransition) {
            $("#quiz-body").stop(true, true).fadeOut(130, function () {
                populateDOM();
                $("#quiz-body").stop(true, true).fadeIn(180);
            });
        } else {
            populateDOM();
        }
    }

    $(document).on("click", ".quiz-option", function () {
        if (isAnswered) return;
        isAnswered = true;
        answeredCount++;

        const selectedIndex = Number($(this).data("index"));
        const correctIndex = quizData[currentIndex].answer;

        $(".quiz-option").prop("disabled", true);

        const $feedback = $("#quiz-feedback").removeClass("d-none alert-success alert-danger").hide();

        if (selectedIndex === correctIndex) {
            score++;
            $("#quiz-score").text(score);
            $(this).removeClass("btn-outline-secondary").addClass("btn-success");
            $feedback
                .addClass("alert-success")
                .text("Correct! Great job.")
                .stop(true, true)
                .slideDown(180);
        } else {
            $(this).removeClass("btn-outline-secondary").addClass("btn-danger");
            $(`.quiz-option[data-index="${correctIndex}"]`)
                .removeClass("btn-outline-secondary")
                .addClass("btn-success");
            $feedback
                .addClass("alert-danger")
                .text(`Wrong! The correct answer is: ${quizData[currentIndex].options[correctIndex]}.`)
                .stop(true, true)
                .slideDown(180);
        }

        updateAccuracy();
        $("#quiz-next-btn").prop("disabled", false);
    });

    $("#quiz-next-btn").on("click", function () {
        currentIndex++;
        if (currentIndex < quizData.length) {
            renderQuestion(true);
        } else {
            showResults();
        }
    });

    function showResults() {
        $("#quiz-progress").css("width", "100%").attr("aria-valuenow", 100);
        $("#quiz-body").addClass("d-none");
        $("#quiz-result").removeClass("d-none").hide().stop(true, true).fadeIn(220);
        $("#quiz-final-score").text(score);

        let rank = "Rookie Sidekick";
        if (score === quizData.length) {
            rank = "Supreme Comic Book Master!";
        } else if (score >= 10) {
            rank = "Justice League & Avengers Member";
        } else if (score >= 6) {
            rank = "Neighborhood Vigilante";
        }
        $("#quiz-rank").text(rank);

        const prevBest = loadBestScore();
        if (!prevBest || score >= prevBest.score) {
            localStorage.setItem(
                BEST_SCORE_KEY,
                JSON.stringify({ score: score, total: quizData.length, rank: rank })
            );
            updateBestBadge();
        }
    }

    $("#quiz-restart-btn").on("click", function () {
        currentIndex = 0;
        score = 0;
        answeredCount = 0;
        $("#quiz-score").text(score);
        updateAccuracy();
        $("#quiz-result").addClass("d-none");
        $("#quiz-body").removeClass("d-none");
        renderQuestion(true);
    });

    // Interactive Glossary & Custom Term Form (localStorage + Validation)
    function loadCustomTerms() {
        try {
            const saved = JSON.parse(localStorage.getItem(CUSTOM_TERMS_KEY));
            return Array.isArray(saved) ? saved : [];
        } catch {
            return [];
        }
    }

    function saveCustomTerms(terms) {
        localStorage.setItem(CUSTOM_TERMS_KEY, JSON.stringify(terms));
    }

    function renderGlossary() {
        const $grid = $("#glossary-grid");
        if (!$grid.length) return;

        const query = ($("#glossary-search").val() || "").trim().toLowerCase();
        const customTerms = loadCustomTerms();
        const allTerms = [...defaultGlossaryTerms, ...customTerms];

        $("#clear-custom-terms").toggleClass("d-none", customTerms.length === 0);

        const filtered = allTerms.filter(
            (item) =>
                !query ||
                item.title.toLowerCase().includes(query) ||
                item.definition.toLowerCase().includes(query)
        );

        $grid.empty();
        $("#glossary-count-text").text(`Showing ${filtered.length} of ${allTerms.length} terms`);

        if (filtered.length === 0) {
            $("#glossary-empty").removeClass("d-none");
            return;
        }

        $("#glossary-empty").addClass("d-none");

        filtered.forEach((item) => {
            const $card = $("<div>").addClass("glossary-card p-4 rounded shadow-sm border");
            const $title = $("<h3>").addClass("h5 text-primary fw-bold mb-2").text(item.title);
            const $desc = $("<p>").addClass("text-body-secondary mb-0").text(item.definition);
            $card.append($title, $desc);
            $grid.append($card);
        });
    }

    $("#glossary-search").on("input", function () {
        renderGlossary();
    });

    $("#glossary-form").on("submit", function (e) {
        e.preventDefault();
        const titleInput = document.getElementById("term-title");
        const defInput = document.getElementById("term-definition");
        if (!titleInput || !defInput) return;

        const titleVal = titleInput.value.trim();
        const defVal = defInput.value.trim();

        const titleValid = titleVal.length >= 2 && titleVal.length <= 40;
        const defValid = defVal.length >= 10 && defVal.length <= 200;

        titleInput.classList.toggle("is-invalid", !titleValid);
        defInput.classList.toggle("is-invalid", !defValid);

        if (!titleValid || !defValid) {
            (!titleValid ? titleInput : defInput).focus();
            return;
        }

        const customTerms = loadCustomTerms();
        customTerms.push({ title: titleVal, definition: defVal });
        saveCustomTerms(customTerms);

        this.reset();
        renderGlossary();

        $("#term-success")
            .removeClass("d-none")
            .hide()
            .stop(true, true)
            .slideDown(180)
            .delay(2500)
            .slideUp(180);
    });

    $("#clear-custom-terms").on("click", function () {
        localStorage.removeItem(CUSTOM_TERMS_KEY);
        renderGlossary();
    });

    renderGlossary();
});
