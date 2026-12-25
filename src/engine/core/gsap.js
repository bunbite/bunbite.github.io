/* GSAP with the plugins this site uses. Everything imports it from here, so the plugins are registered exactly once. */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';

gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin);
gsap.ticker.lagSmoothing(0); // animations finish on time even when a slow phone drops frames
export { gsap, ScrollTrigger, SplitText, DrawSVGPlugin };
