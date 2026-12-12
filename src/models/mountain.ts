import * as T from 'three';
import { part, rockMat } from '../main';
export function makeMountain(parent:T.Group){return part(parent,new T.ConeGeometry(2,4,4),rockMat,0,2,0);}
