import * as T from 'three';
import { part, hammerHead, themes, activeTheme } from '../main';

export function makeChristmasPresent(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const gift=new T.Group();root.add(gift);
 const body=new T.MeshStandardMaterial({roughness:.82,flatShading:true});
 const lid=new T.MeshStandardMaterial({roughness:.76,flatShading:true});
 const ribbon=new T.MeshStandardMaterial({roughness:.65});
 part(gift,hammerHead(.52,.49,.52,.045),body,0,.255,0);
 part(gift,hammerHead(.60,.17,.60,.025),lid,0,.565,0);
 for(const side of [-1,1]){
  part(gift,new T.BoxGeometry(.115,.49,.012),ribbon,0,.255,side*.263);
  part(gift,new T.BoxGeometry(.012,.49,.115),ribbon,side*.263,.255,0);
  part(gift,new T.BoxGeometry(.115,.17,.012),ribbon,0,.565,side*.303);
  part(gift,new T.BoxGeometry(.012,.17,.115),ribbon,side*.303,.565,0);
 }
 part(gift,new T.BoxGeometry(.115,.012,.60),ribbon,0,.654,0);
 part(gift,new T.BoxGeometry(.60,.012,.115),ribbon,0,.655,0);
 function animate(time:number){
  const theme=themes[activeTheme],evening=activeTheme===12,night=activeTheme===13;
  body.color.setHex(evening?0x4a9b25:night?0x237d49:theme.body);
  lid.color.setHex(evening?0x83c83c:night?0x42ae79:theme.top);
  ribbon.color.setHex(evening?0xf05a32:night?0xc92d43:theme.accent);
  gift.position.x=.17*Math.sin(time*Math.PI*2/1.65);
 }
 animate(0);return {root,animate};
}
