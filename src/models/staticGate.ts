import type * as T from 'three';
import { makeOverheadGate } from './overheadGate';
export const makeStaticGate=(parent:T.Group)=>makeOverheadGate(parent,'static');
