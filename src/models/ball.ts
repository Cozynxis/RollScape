import type * as T from 'three';
import { part, ball, BALL_RADIUS } from '../main';
export function makeBallPreview(parent:T.Group){return part(parent,ball.geometry,ball.material,0,BALL_RADIUS,0);}
