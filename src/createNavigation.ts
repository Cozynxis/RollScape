/** Row zero is the bottom of the editor. Increasing row numbers move forward/up. */
export function trackViewportRows(height:number,cellSize:number):number{
 return Math.max(1,Math.floor((height-24)/cellSize));
}
export function trackMaxOffset(length:number,visibleRows:number):number{
 return Math.max(0,length-visibleRows+1);
}
export function trackOffset(offset:number,length:number,visibleRows:number):number{
 return Math.max(0,Math.min(trackMaxOffset(length,visibleRows),Math.round(offset)||0));
}
export function trackJump(row:number,length:number,visibleRows:number):number{
 return trackOffset(row-Math.floor(visibleRows/2),length,visibleRows);
}
/** Convert mouse-wheel and trackpad movement to rows, keeping partial trackpad deltas. */
export function trackWheel(deltaY:number,deltaMode:number,height:number,remainder:number,timeSinceLast:number){
 const delta=-deltaY*(deltaMode===1?32:deltaMode===2?height:1);
 if(timeSinceLast>180||Math.sign(remainder)!==Math.sign(delta))remainder=0;
 const total=remainder+delta,rows=Math.trunc(total/40)||0;
 return {rows,remainder:total-rows*40};
}
