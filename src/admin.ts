import './createEditor.css';
import './releasePlanner.css';
import './style.css';
import {mountAdmin} from './suggestions';
import {mountCreate} from './createEditor';
void mountAdmin(document.querySelector<HTMLElement>('#admin-root')!,mountCreate);