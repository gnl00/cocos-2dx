# cocos-2dx helloworld

## some concept

> https://docs.cocos.com/cocos2d-x/manual/zh/

## getting start

> https://docs.cocos.com/creator/3.8/manual/zh/getting-started/first-game-2d/

### button event

> https://docs.cocos.com/creator/3.8/manual/zh/ui-system/components/editor/button.html

0. setup your script

```ts
import { _decorator, Component, director } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('SceneController')
export class SceneController extends Component {

    /**
     * 切换到游戏场景
     */
    onStartButtonClicked() {
        console.log('Loading scene-game...');
        director.loadScene('scene-game');
    }

    /**
     * 切换到主菜单场景
     */
    onMenuButtonClicked() {
        console.log('Loading scene-menu...');
        director.loadScene('scene-start');
    }
}
```

1. create a new Node under Canvas(same scene with your Button)

2. select NewNode => Add Component => select your controller script

3. goback to your Button => Click Events => select NewNode => select Controller => select the method you need

4. try it now

## Screenshot

![screenshot](screenshot.png)


## Assets from

> https://kenney.nl/assets