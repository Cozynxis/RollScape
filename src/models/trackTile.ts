import * as T from 'three';
import { part, box, trim, mats } from '../main';
export function makeTrackTile(parent:T.Group){part(parent,box,trim,0,-.12,0);part(parent,new T.BoxGeometry(.94,.035,.94),mats[0],0,.006,0);}
