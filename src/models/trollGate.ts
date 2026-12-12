import type * as T from 'three';
import { makeOverheadGate } from './overheadGate';
export const makeTrollGate=(parent:T.Group)=>makeOverheadGate(parent,'close');
