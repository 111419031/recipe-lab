
/* =========================================
   食譜所 RECIPE LAB
   STEP 03：網站互動功能
========================================= */


/* =========================================
   01. 全域資料
========================================= */

// 已選取的主要食材
const selectedIngredients = new Set();

// 不喜歡的食材
const avoidedIngredients = new Set();

// 目前所在的分類索引
let currentCategoryIndex = 0;

// 分類滑動鎖定，避免一次滾輪跳過多個分類
let isScrolling = false;
// 滑鼠靜止提示功能
const scrollHint = document.querySelector("#scroll-hint");

let hintTimer = null;

// 頁面元素
const homePage = document.querySelector("#page-home");
const selectPage = document.querySelector("#page-select");
const resultPage = document.querySelector("#page-result");

const categoryTrack = document.querySelector("#category-track");
const categoryPanels = document.querySelectorAll(".category-panel");

const basketArea = document.querySelector("#shopping-basket-area");
const basketItems = document.querySelector("#basket-items");

const startButton = document.querySelector("#start-btn");
const confirmButton = document.querySelector("#confirm-selection-btn");

const categoryProgressText = document.querySelector(
    "#category-progress-text"
);


/* =========================================
   02. 頁面切換功能
========================================= */

// 切換到指定頁面
function showPage(page) {

    homePage.classList.remove("active");
    selectPage.classList.remove("active");
    resultPage.classList.remove("active");

    page.classList.add("active");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}


// 首頁 START 按鈕
startButton.addEventListener("click", () => {

    showPage(selectPage);
    // 進入食材選取頁後開始計算滑鼠靜止時間
    hideScrollHint();
    scheduleScrollHint();

    // 回到第一個食材分類
    currentCategoryIndex = 0;

    categoryTrack.scrollTo({
        left: 0,
        behavior: "smooth"
    });

    updateCategoryProgress();

});


// 食材選取頁 NEXT 按鈕
confirmButton.addEventListener("click", () => {

    // 至少需要選擇一種主要食材
    if (selectedIngredients.size === 0) {

        alert("請先選擇至少一種主要食材！");

        return;
    }

    // 取得不喜歡的食材
    updateAvoidedIngredients();

    // 切換到結果頁
    showPage(resultPage);

    // 通知食譜推薦程式開始工作
    if (typeof window.startRecipeRecommendation === "function") {

        window.startRecipeRecommendation(
            Array.from(selectedIngredients),
            Array.from(avoidedIngredients)
        );

    } else {

        console.warn(
            "尚未載入食譜推薦功能，請確認 STEP 04 的 recipes.js。"
        );

    }

});


/* =========================================
   03. 水平分類滑動
========================================= */

/* =========================================
   滑鼠靜止提示控制
========================================= */

// 隱藏提示文字
function hideScrollHint() {

    if (!scrollHint) return;

    scrollHint.classList.remove("show");

    clearTimeout(hintTimer);

}


// 滑鼠靜止一段時間後顯示提示
function scheduleScrollHint() {

    if (!scrollHint) return;

    clearTimeout(hintTimer);

    hintTimer = setTimeout(() => {

        // 只有在食材選取頁顯示
        if (selectPage.classList.contains("active")) {

            scrollHint.classList.add("show");

        }

    }, 1000);

}


// 滑鼠移動時隱藏提示，重新計算靜止時間
selectPage.addEventListener("mousemove", () => {

    hideScrollHint();

    scheduleScrollHint();

});


// 滑鼠離開食材選取頁時隱藏提示
selectPage.addEventListener("mouseleave", () => {

    hideScrollHint();

});


// 滑鼠點擊時也先隱藏提示
selectPage.addEventListener("mousedown", () => {

    hideScrollHint();

    scheduleScrollHint();

});


// 使用滑鼠滾輪控制分類向右或向左移動
categoryTrack.addEventListener("wheel", (event) => {

    // 防止頁面上下捲動
    event.preventDefault();

    // 滾動時隱藏操作提示
    hideScrollHint();

    // 滾動停止一段時間後重新顯示
    scheduleScrollHint();

    // 避免動畫尚未完成時再次觸發
    if (isScrolling) {
        return;
    }

    // 判斷滾輪方向
    const direction =
        event.deltaY > 0 || event.deltaX > 0 ? 1 : -1;

    // 計算下一個分類
    const nextIndex = Math.max(
        0,
        Math.min(
            categoryPanels.length - 1,
            currentCategoryIndex + direction
        )
    );

    // 沒有移動需求就結束
    if (nextIndex === currentCategoryIndex) {
        return;
    }

    currentCategoryIndex = nextIndex;

    // 開始滑動鎖定
    isScrolling = true;

    // 移動到指定分類
    categoryTrack.scrollTo({
        left: categoryPanels[currentCategoryIndex].offsetLeft,
        behavior: "smooth"
    });

    // 更新分類進度
    updateCategoryProgress();

    // 動畫結束後解除鎖定
    setTimeout(() => {
        isScrolling = false;
    }, 850);

}, { passive: false });


// 更新分類進度文字
function updateCategoryProgress() {

    const currentNumber = String(
        currentCategoryIndex + 1
    ).padStart(2, "0");

    const totalNumber = String(
        categoryPanels.length
    ).padStart(2, "0");

    categoryProgressText.textContent =
        `${currentNumber} / ${totalNumber}`;

}


// 支援觸控板或其他方式造成的水平捲動
categoryTrack.addEventListener("scroll", () => {

    if (isScrolling) {
        return;
    }

    const panelWidth = categoryTrack.clientWidth;

    if (panelWidth === 0) {
        return;
    }

    currentCategoryIndex = Math.round(
        categoryTrack.scrollLeft / panelWidth
    );

    currentCategoryIndex = Math.max(
        0,
        Math.min(categoryPanels.length - 1, currentCategoryIndex)
    );

    updateCategoryProgress();

});


/* =========================================
   04. 購物籃位置
========================================= */

/* =========================================
   04. 購物籃位置
========================================= */

// 購物籃依照四個分類的滑動進度移動
function updateBasketPosition() {

    if (!basketArea || !categoryTrack) {
        return;
    }

    // 取得分類區域目前可滑動的總距離
    const maxScroll =
        categoryTrack.scrollWidth - categoryTrack.clientWidth;

    // 取得目前的滑動比例（0～1）
    const progress = maxScroll > 0
        ? Math.max(
            0,
            Math.min(1, categoryTrack.scrollLeft / maxScroll)
        )
        : 0;

    // 取得購物籃目前的 CSS 左側位置
    const startLeft = parseFloat(
        getComputedStyle(basketArea).left
    ) || 0;

    // 取得購物籃實際寬度
    const basketWidth =
        basketArea.getBoundingClientRect().width;

    // 計算購物籃最右側仍可保留的空間
    const maxShift = Math.max(
        0,
        window.innerWidth - basketWidth - startLeft * 2
    );

    // 根據分類進度計算移動距離
    const movement = maxShift * progress;

    // 更新購物籃位置
    basketArea.style.transform =
        `translateX(${movement}px)`;

}


// 分類滑動時同步移動購物籃
categoryTrack.addEventListener(
    "scroll",
    updateBasketPosition,
    { passive: true }
);


// 螢幕尺寸改變時重新計算
window.addEventListener(
    "resize",
    updateBasketPosition
);


/* =========================================
   05. 食材選取功能
========================================= */

// 取得所有食材卡片
const ingredientCards = document.querySelectorAll(
    ".ingredient-card"
);

/* =========================================
   05A. 食材介紹與長按動畫
========================================= */

// 每種食材的營養特色介紹
const ingredientDescriptions = {
    "白米": "我是成分單純、好消化的碳水化合物來源！",
    "麵類": "我主要提供碳水化合物，能為身體補充活動所需的能量！",
    "馬鈴薯泥": "我含有澱粉，也能提供鉀，是日常飲食中的能量來源！",
    "穀物": "全穀類含有膳食纖維與多種維生素，是均衡飲食的好幫手！",

    "豬肉": "我富含蛋白質，也含有維生素 B1，能參與身體能量代謝！",
    "雞肉": "我是優質蛋白質來源，也含有維生素 B 群！",
    "牛肉": "我含有蛋白質、鐵與維生素 B12，有助於維持正常生理機能！",
    "魚肉": "我提供優質蛋白質，部分魚類還含有 Omega-3 脂肪酸！",
    "豆腐": "我是植物性蛋白質來源，也能依製作方式提供不同含量的鈣！",
    "雞蛋": "我含有優質蛋白質、膽鹼及多種營養素，是營養豐富的食材！",

    "高麗菜": "我含有維生素 C、維生素 K 與膳食纖維！",
    "青花菜": "我富含維生素 C，也含有葉酸與膳食纖維！",
    "白菜": "我水分充足、熱量低，也能提供膳食纖維與維生素！",
    "菠菜": "我含有葉酸、維生素 K 與植物性鐵質！",
    "空心菜": "我含有膳食纖維、β-胡蘿蔔素及多種維生素！",
    "小黃瓜": "我含有豐富水分，口感清爽，也能補充少量膳食纖維！"
};


// 建立食材介紹框
function showIngredientInfo(card) {

    const ingredientName = card.dataset.ingredient;
    const description = ingredientDescriptions[ingredientName];

    // 沒有介紹資料就不顯示
    if (!description) return;

    // 避免重複建立介紹框
    hideIngredientInfo(card);

    const bubble = document.createElement("div");

    bubble.className = "ingredient-info-bubble";
    bubble.textContent = description;

    bubble.setAttribute("role", "status");
    bubble.setAttribute("aria-live", "polite");

    // 依照食材所在位置決定介紹框方向
    const cardPosition = card.getBoundingClientRect();

    if (cardPosition.left + cardPosition.width / 2 > window.innerWidth / 2) {
        bubble.classList.add("bubble-left");
    } else {
        bubble.classList.add("bubble-right");
    }

    card.appendChild(bubble);

    // 提高目前食材的顯示層級
    card.classList.add("info-active");

    // 啟動晃動動畫
    card.classList.add("info-wobble");

    // 晃動結束後移除動畫狀態
    setTimeout(() => {
        card.classList.remove("info-wobble");
    }, 2000);

}


// 關閉食材介紹框
function hideIngredientInfo(card) {

    const oldBubble = card.querySelector(".ingredient-info-bubble");

    if (oldBubble) {
        oldBubble.remove();
    }

    card.classList.remove("info-active");
    card.classList.remove("info-wobble");

}


// 每張食材卡片分別設定 5 秒計時器
ingredientCards.forEach((card) => {

    let holdTimer = null;
    let bubbleTimer = null;
    let holdTriggered = false;
    let pointerStart = null;

    // 開始計時
    function startIngredientTimer() {

        clearTimeout(holdTimer);
        clearTimeout(bubbleTimer);

        holdTriggered = false;

        holdTimer = setTimeout(() => {

            holdTriggered = true;

            showIngredientInfo(card);

        }, 5000);

    }


    // 取消計時
    function cancelIngredientTimer() {

        clearTimeout(holdTimer);

    }


    // 電腦：滑鼠進入食材後開始計時
    card.addEventListener("pointerenter", (event) => {

        if (event.pointerType !== "mouse") return;

        startIngredientTimer();

    });


    // 電腦：滑鼠離開食材後取消計時並關閉介紹
    card.addEventListener("pointerleave", (event) => {

        if (event.pointerType !== "mouse") return;

        cancelIngredientTimer();
        hideIngredientInfo(card);

    });


    // 手機與平板：手指按住食材開始計時
    card.addEventListener("pointerdown", (event) => {

        if (event.pointerType !== "touch") return;

        pointerStart = {
            x: event.clientX,
            y: event.clientY
        };

        startIngredientTimer();

    });


    // 手指移動太多時，取消長按計時
    card.addEventListener("pointermove", (event) => {

        if (event.pointerType !== "touch" || !pointerStart) return;

        const moveX = Math.abs(event.clientX - pointerStart.x);
        const moveY = Math.abs(event.clientY - pointerStart.y);

        if (moveX > 12 || moveY > 12) {

            cancelIngredientTimer();

            pointerStart = null;

        }

    });


    // 手指放開
    card.addEventListener("pointerup", (event) => {

        if (event.pointerType !== "touch") return;

        cancelIngredientTimer();

        pointerStart = null;

        // 如果已經觸發長按，阻止接下來的 click 選取
        if (holdTriggered) {

            card.dataset.suppressNextClick = "true";

            // 長按介紹框短暫保留，之後自動關閉
            bubbleTimer = setTimeout(() => {

                hideIngredientInfo(card);

            }, 4500);

            // 清除 click 防止旗標
            setTimeout(() => {

                card.dataset.suppressNextClick = "false";

            }, 800);

        }

    });


    // 手指中途取消操作
    card.addEventListener("pointercancel", () => {

        cancelIngredientTimer();

        pointerStart = null;

        holdTriggered = false;

    });


    // 避免手機長按跳出瀏覽器預設選單
    card.addEventListener("contextmenu", (event) => {

        event.preventDefault();

    });

});


// 為每張食材卡片加入點擊事件

// 為每張食材卡片加入點擊事件
ingredientCards.forEach((card) => {

    card.addEventListener("click", () => {

        // 長按已經觸發介紹時，不執行食材選取
        if (card.dataset.suppressNextClick === "true") {

            card.dataset.suppressNextClick = "false";

            return;

        }

        const ingredientName = card.dataset.ingredient;

        // 如果已經選取，就取消選取
        if (selectedIngredients.has(ingredientName)) {

            removeIngredient(ingredientName);

        } else {

            addIngredient(card, ingredientName);

        }

    });

});



// 選取食材
function addIngredient(card, ingredientName) {

    // 加入已選清單
    selectedIngredients.add(ingredientName);

    // 卡片增加選取樣式
    card.classList.add("selected");

    // 執行飛入購物籃動畫
    animateIngredientToBasket(card);

}


// 移除食材
function removeIngredient(ingredientName) {

    selectedIngredients.delete(ingredientName);

    // 找到原本的食材卡片
    const originalCard = document.querySelector(
        `.ingredient-card[data-ingredient="${ingredientName}"]`
    );

    if (originalCard) {

        originalCard.classList.remove("selected");

    }

    // 移除購物籃中的食材
    const basketItem = basketItems.querySelector(
        `[data-ingredient="${ingredientName}"]`
    );

    if (basketItem) {

        basketItem.remove();

    }

}


/* =========================================
   06. 食材飛入購物籃動畫
========================================= */

function animateIngredientToBasket(card) {

    const image = card.querySelector("img");

    if (!image) {
        return;
    }

    // 取得食材原本的位置
    const startPosition = image.getBoundingClientRect();

    // 取得購物籃的位置
    const basketPosition = basketArea.getBoundingClientRect();

    // 建立飛行用圖片
    const flyingImage = document.createElement("img");

    flyingImage.src = image.src;
    flyingImage.alt = image.alt;

    flyingImage.classList.add("flying-ingredient");

    // 設定起始位置
    flyingImage.style.position = "fixed";
    flyingImage.style.left = `${startPosition.left}px`;
    flyingImage.style.top = `${startPosition.top}px`;
    flyingImage.style.width = `${startPosition.width}px`;
    flyingImage.style.height = `${startPosition.height}px`;

    flyingImage.style.zIndex = "9999";
    flyingImage.style.pointerEvents = "none";

    document.body.appendChild(flyingImage);

    // 強制瀏覽器讀取初始位置
    flyingImage.getBoundingClientRect();

    // 計算終點位置
    const endX =
        basketPosition.left + basketPosition.width / 2;

    const endY =
        basketPosition.top + basketPosition.height / 2;

    // 開始移動與縮小
    flyingImage.style.transition =
        "all 0.65s cubic-bezier(0.2, 0.8, 0.2, 1)";

    flyingImage.style.left = `${endX}px`;
    flyingImage.style.top = `${endY}px`;
    flyingImage.style.width = "25px";
    flyingImage.style.height = "25px";
    flyingImage.style.opacity = "0.4";

    // 動畫結束後移除飛行圖片
    flyingImage.addEventListener("transitionend", () => {

        flyingImage.remove();

        // 將食材正式放入購物籃
        createBasketItem(image, card.dataset.ingredient);

    }, { once: true });

}


// 建立購物籃中的食材
function createBasketItem(originalImage, ingredientName) {

    const basketItem = document.createElement("button");

    basketItem.type = "button";

    basketItem.classList.add("basket-item");

    basketItem.dataset.ingredient = ingredientName;

    basketItem.setAttribute(
        "aria-label",
        `移除${ingredientName}`
    );

    // 建立食材圖片
    const image = document.createElement("img");

    image.src = originalImage.src;
    image.alt = ingredientName;

    basketItem.appendChild(image);

    // 點擊購物籃中的食材即可移除
    basketItem.addEventListener("click", () => {

        removeIngredient(ingredientName);

    });

    basketItems.appendChild(basketItem);

}


/* =========================================
   07. 不喜歡的食材設定
========================================= */

const avoidOptions = document.querySelectorAll(
    ".avoid-option"
);


// 更新不喜歡的食材清單
function updateAvoidedIngredients() {

    avoidedIngredients.clear();

    avoidOptions.forEach((option) => {

        if (option.checked) {

            avoidedIngredients.add(option.value);

        }

    });

}


/* =========================================
   08. 食譜回饋按鈕
========================================= */

const feedbackButtons = document.querySelectorAll(
    ".feedback-btn"
);


// 使用者選擇喜歡或不喜歡後，隱藏兩個按鈕
feedbackButtons.forEach((button) => {

    button.addEventListener("click", () => {

        feedbackButtons.forEach((otherButton) => {

            otherButton.hidden = true;

        });

    });

});


// 每次顯示新食譜時，重新顯示反饋按鈕
window.resetRecipeFeedback = function () {

    feedbackButtons.forEach((button) => {

        button.hidden = false;

        button.classList.remove("active");

    });

};

/* =========================================
   09. 結果頁 NEXT / RESTART 按鈕
========================================= */

const recipeNextButton = document.querySelector(
    "#recipe-next-btn"
);

const recipeRestartButton = document.querySelector(
    "#recipe-restart-btn"
);


// NEXT：只負責切換下一道食譜
recipeNextButton.addEventListener("click", () => {

    if (typeof window.showNextRecipe === "function") {

        window.showNextRecipe();

    }

});


// RESTART：直接返回首頁
recipeRestartButton.addEventListener("click", () => {

    resetWebsite();

});


// 回首頁並重置網站
function resetWebsite() {

    // 清空食材選取資料
    selectedIngredients.clear();

    avoidedIngredients.clear();

    // 清除食材卡片選取狀態
    ingredientCards.forEach((card) => {

        card.classList.remove("selected");

    });

    // 清空購物籃
    basketItems.innerHTML = "";

    // 清除不喜歡的食材選項
    avoidOptions.forEach((option) => {

        option.checked = false;

    });

    // 清除回饋按鈕狀態
    feedbackButtons.forEach((button) => {

        button.hidden = false;

        button.classList.remove("active");

    });

    // 重設分類位置
    currentCategoryIndex = 0;

    categoryTrack.scrollTo({
        left: 0,
        behavior: "auto"
    });

    updateCategoryProgress();

    updateBasketPosition();

    // 重設 NEXT 按鈕
    recipeNextButton.hidden = false;

    // RESTART 始終可以使用
    recipeRestartButton.hidden = false;

    // 重設按鈕文字
    recipeNextButton.textContent = "NEXT";

    // 回到首頁
    showPage(homePage);

}


// 初始化
updateCategoryProgress();

updateBasketPosition();
