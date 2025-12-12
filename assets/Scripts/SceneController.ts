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
