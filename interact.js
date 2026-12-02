const draggableImageIds = [
  "flesh-thumb",
  "flesh-mid",
  "flesh-index",
  "flesh-palm",
  "thumb",
  "mid",
  "index",
  "palm",
  "pen",
];

const handPeel = document.getElementById("hand-peel");
const prefersReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
);

function swayHandPeel(timestamp) {
  const sway = Math.sin(timestamp / 650) * 5;
  handPeel.style.setProperty("--hand-peel-sway", `${sway.toFixed(2)}px`);

  if (!prefersReducedMotion.matches) {
    window.requestAnimationFrame(swayHandPeel);
  }
}

if (prefersReducedMotion.matches) {
  handPeel.style.setProperty("--hand-peel-sway", "0px");
} else {
  window.requestAnimationFrame(swayHandPeel);
}

let draggedImage = null;
let activePointerId = null;
let dragStartPointerX = 0;
let dragStartPointerY = 0;
let dragStartLeft = 0;
let dragStartTop = 0;
let dragZIndex = 1;
const dragInitialResponse = 0.35;
const dragFullResponse = 0.95;
const dragResponseDistance = 180;

function resistedDragOffset(distance) {
  const magnitude = Math.abs(distance);
  const easedDistance =
    magnitude -
    dragResponseDistance * (1 - Math.exp(-magnitude / dragResponseDistance));
  const movement =
    dragInitialResponse * magnitude +
    (dragFullResponse - dragInitialResponse) * easedDistance;
  return Math.sign(distance) * movement;
}

draggableImageIds.forEach((id) => {
  const image = document.getElementById(id);

  image.draggable = false;
  image.addEventListener("pointerdown", (event) => {
    if (draggedImage || event.button !== 0) {
      return;
    }

    const imageRect = image.getBoundingClientRect();
    const parentRect = image.parentElement.getBoundingClientRect();
    const imageStyle = getComputedStyle(image);
    if (imageStyle.position === "relative") {
      dragStartLeft = parseFloat(imageStyle.left) || 0;
      dragStartTop = parseFloat(imageStyle.top) || 0;
    } else {
      dragStartLeft = imageRect.left - parentRect.left;
      dragStartTop = imageRect.top - parentRect.top;
    }
    dragStartPointerX = event.clientX - parentRect.left;
    dragStartPointerY = event.clientY - parentRect.top;
    image.style.left = `${dragStartLeft}px`;
    image.style.top = `${dragStartTop}px`;
    image.style.right = "auto";
    if (imageStyle.position !== "relative") {
      image.style.transform = "none";
    }
    image.style.zIndex = `${++dragZIndex}`;
    image.style.cursor = "grabbing";
    draggedImage = image;
    activePointerId = event.pointerId;
    image.setPointerCapture(activePointerId);
    event.preventDefault();
  });
});

window.addEventListener("pointermove", (event) => {
  if (!draggedImage || event.pointerId !== activePointerId) {
    return;
  }

  const parentRect = draggedImage.parentElement.getBoundingClientRect();
  const pointerX = event.clientX - parentRect.left;
  const pointerY = event.clientY - parentRect.top;
  draggedImage.style.left = `${
    dragStartLeft + resistedDragOffset(pointerX - dragStartPointerX)
  }px`;
  draggedImage.style.top = `${
    dragStartTop + resistedDragOffset(pointerY - dragStartPointerY)
  }px`;
});

function finishDragging(event) {
  if (!draggedImage || event.pointerId !== activePointerId) {
    return;
  }

  draggedImage.style.cursor = "grab";
  draggedImage.releasePointerCapture(activePointerId);
  draggedImage = null;
  activePointerId = null;
}

window.addEventListener("pointerup", finishDragging);
window.addEventListener("pointercancel", finishDragging);

const pillow = document.getElementById("pillows");
const pillowTrail = document.getElementById("pillow-trail");
const pillowTrailContext = pillowTrail.getContext("2d");
const pillowPrint = new Image();
let pillowTrailInterval = null;
let pillowLastFade = 0;
let pillowLastActivity = 0;
let pillowLastStamp = 0;
const pillowTrailFadeDuration = 1600;
const pillowTrailFadeTimeConstant = 500;
const pillowTrailStampInterval = 140;

function stampPillowPrint(point) {
  if (!pillowPrint.complete || !pillowPrint.naturalWidth) {
    return;
  }

  const bounds = pillow.getBoundingClientRect();
  const height = Math.max(80, Math.min(150, bounds.height * 0.24));
  const width = (height * pillowPrint.naturalWidth) / pillowPrint.naturalHeight;

  pillowTrailContext.save();
  pillowTrailContext.translate(point.x, point.y);
  pillowTrailContext.rotate(Math.random() * Math.PI * 2);
  pillowTrailContext.globalCompositeOperation = "multiply";
  pillowTrailContext.drawImage(
    pillowPrint,
    -width / 2,
    -height / 2,
    width,
    height
  );
  pillowTrailContext.restore();
}

function fadePillowTrail(elapsed) {
  if (elapsed <= 0) {
    return;
  }

  const bounds = pillow.getBoundingClientRect();
  pillowTrailContext.globalCompositeOperation = "destination-out";
  pillowTrailContext.globalAlpha =
    1 - Math.exp(-elapsed / pillowTrailFadeTimeConstant);
  pillowTrailContext.fillStyle = "#000";
  pillowTrailContext.fillRect(0, 0, bounds.width, bounds.height);
  pillowTrailContext.globalAlpha = 1;
  pillowTrailContext.globalCompositeOperation = "source-over";
}

function updatePillowTrail() {
  const now = performance.now();
  if (pillowLastFade) {
    fadePillowTrail(now - pillowLastFade);
  }
  pillowLastFade = now;

  if (now - pillowLastActivity >= pillowTrailFadeDuration) {
    const bounds = pillow.getBoundingClientRect();
    pillowTrailContext.clearRect(0, 0, bounds.width, bounds.height);
    window.clearInterval(pillowTrailInterval);
    pillowTrailInterval = null;
    pillowLastFade = 0;
    pillowLastStamp = 0;
  }
}

function resizePillowTrail() {
  const bounds = pillow.getBoundingClientRect();
  if (!bounds.width || !bounds.height) {
    return;
  }

  const oldTrail = document.createElement("canvas");
  oldTrail.width = pillowTrail.width;
  oldTrail.height = pillowTrail.height;
  if (oldTrail.width && oldTrail.height) {
    oldTrail.getContext("2d").drawImage(pillowTrail, 0, 0);
  }

  const deviceScale = window.devicePixelRatio || 1;
  pillowTrail.width = Math.round(bounds.width * deviceScale);
  pillowTrail.height = Math.round(bounds.height * deviceScale);
  pillowTrailContext.setTransform(deviceScale, 0, 0, deviceScale, 0, 0);

  if (oldTrail.width && oldTrail.height) {
    pillowTrailContext.drawImage(
      oldTrail,
      0,
      0,
      oldTrail.width,
      oldTrail.height,
      0,
      0,
      bounds.width,
      bounds.height
    );
  }
}

function revealPillowTrail(event, forceStamp) {
  const now = performance.now();
  const bounds = pillow.getBoundingClientRect();
  const point = {
    x: event.clientX - bounds.left,
    y: event.clientY - bounds.top,
  };

  pillowLastActivity = now;
  if (forceStamp || now - pillowLastStamp >= pillowTrailStampInterval) {
    stampPillowPrint(point);
    pillowLastStamp = now;
  }

  if (!pillowTrailInterval) {
    pillowLastFade = now;
    pillowTrailInterval = window.setInterval(updatePillowTrail, 40);
  }
}

pillow.addEventListener("pointerenter", (event) =>
  revealPillowTrail(event, true)
);
pillow.addEventListener("pointermove", (event) =>
  revealPillowTrail(event, false)
);
window.addEventListener("resize", resizePillowTrail);
pillow.addEventListener("load", resizePillowTrail, { once: true });
pillowPrint.src = "elements/print.png";
resizePillowTrail();

const chain = document.getElementById("chain");
const chainEndpoint = document.getElementById("v25");
const chainBaseHeight = chain.offsetHeight;
const chainViewportGap = 100;

function updateChainLength() {
  const chainTop = chain.getBoundingClientRect().top + window.scrollY;
  const phraseTop = chainEndpoint.getBoundingClientRect().top + window.scrollY;
  const viewportEnd = window.scrollY + window.innerHeight - chainViewportGap;
  const chainEnd = Math.min(viewportEnd, phraseTop);
  const chainLength = Math.max(0, chainEnd - chainTop);

  chain.style.setProperty("--chain-scale", `${chainLength / chainBaseHeight}`);
}

window.addEventListener("scroll", updateChainLength, { passive: true });
window.addEventListener("resize", updateChainLength);
window.addEventListener("load", updateChainLength, { once: true });
updateChainLength();

const againLink = document.getElementById("again");
const flipOverlay = document.getElementById("flip-overlay");
const flipAnimation = document.getElementById("flip-animation");
const surrenderTitle = document.getElementById("surrender");
let flipTimeout;
let flipCleanupTimeout;
let flipRevealTimeout;
let flipLoadHandler;
let flipErrorHandler;
let flipRequestId = 0;

againLink.addEventListener("click", () => {
  const requestId = ++flipRequestId;
  window.clearTimeout(flipTimeout);
  window.clearTimeout(flipCleanupTimeout);
  window.clearTimeout(flipRevealTimeout);
  flipOverlay.classList.remove("is-visible");
  surrenderTitle.classList.remove("is-over-flip");
  surrenderTitle.classList.add("is-hidden-for-flip");
  void flipOverlay.offsetWidth;
  flipAnimation.removeAttribute("src");

  if (flipLoadHandler) {
    flipAnimation.removeEventListener("load", flipLoadHandler);
  }
  if (flipErrorHandler) {
    flipAnimation.removeEventListener("error", flipErrorHandler);
  }

  flipLoadHandler = () => {
    if (requestId !== flipRequestId) {
      return;
    }

    flipLoadHandler = null;
    if (flipErrorHandler) {
      flipAnimation.removeEventListener("error", flipErrorHandler);
      flipErrorHandler = null;
    }
    flipOverlay.classList.add("is-visible");
    flipRevealTimeout = window.setTimeout(() => {
      if (requestId !== flipRequestId) {
        return;
      }

      surrenderTitle.classList.remove("is-hidden-for-flip");
      surrenderTitle.classList.add("is-over-flip");
    }, 500);
    flipTimeout = window.setTimeout(() => {
      flipOverlay.classList.remove("is-visible");
      flipCleanupTimeout = window.setTimeout(() => {
        if (requestId === flipRequestId) {
          surrenderTitle.classList.remove("is-over-flip", "is-hidden-for-flip");
          flipAnimation.removeAttribute("src");
        }
      }, 250);
    }, 1000);
  };

  flipErrorHandler = () => {
    if (requestId !== flipRequestId) {
      return;
    }

    flipErrorHandler = null;
    if (flipLoadHandler) {
      flipAnimation.removeEventListener("load", flipLoadHandler);
      flipLoadHandler = null;
    }
    surrenderTitle.classList.remove("is-hidden-for-flip", "is-over-flip");
    console.error("Failed to load flip animation:", flipAnimation.dataset.src);
  };

  flipAnimation.addEventListener("load", flipLoadHandler, { once: true });
  flipAnimation.addEventListener("error", flipErrorHandler, { once: true });
  flipAnimation.src = flipAnimation.dataset.src;
});
