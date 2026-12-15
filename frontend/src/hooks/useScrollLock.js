import { useEffect } from "react";

let activeLocks = 0;
let savedScrollY = 0;
let prevHtmlOverflow = "";
let prevBodyOverflow = "";
let prevBodyPosition = "";
let prevBodyTop = "";
let prevBodyLeft = "";
let prevBodyRight = "";
let prevBodyWidth = "";

function lockBackgroundScroll() {
  if (activeLocks === 0) {
    savedScrollY = window.scrollY || window.pageYOffset || 0;
    const html = document.documentElement;
    const body = document.body;

    prevHtmlOverflow = html.style.overflow;
    prevBodyOverflow = body.style.overflow;
    prevBodyPosition = body.style.position;
    prevBodyTop = body.style.top;
    prevBodyLeft = body.style.left;
    prevBodyRight = body.style.right;
    prevBodyWidth = body.style.width;

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${savedScrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
  }
  activeLocks += 1;
}

function unlockBackgroundScroll() {
  if (activeLocks === 0) return;
  activeLocks -= 1;

  if (activeLocks === 0) {
    const html = document.documentElement;
    const body = document.body;
    const prevBehavior = html.style.scrollBehavior;

    html.style.overflow = prevHtmlOverflow;
    body.style.overflow = prevBodyOverflow;
    body.style.position = prevBodyPosition;
    body.style.top = prevBodyTop;
    body.style.left = prevBodyLeft;
    body.style.right = prevBodyRight;
    body.style.width = prevBodyWidth;

    html.style.scrollBehavior = "auto";
    window.scrollTo(0, savedScrollY);
    html.style.scrollBehavior = prevBehavior;
  }
}

export function useScrollLock(locked) {
  useEffect(() => {
    if (!locked) return undefined;
    lockBackgroundScroll();
    return () => unlockBackgroundScroll();
  }, [locked]);
}
