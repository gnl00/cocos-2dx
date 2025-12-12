import { _decorator, Component, Node, Sprite, SpriteFrame, UITransform, instantiate, resources } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('StoneSpriteGenerator')
export class StoneSpriteGenerator extends Component {

    @property(SpriteFrame)
    stoneSpriteFrame: SpriteFrame = null!;

    @property
    stoneCount: number = 5;

    @property
    spacing: number = 80; // 每个石头之间的间距

    @property
    stoneWidth: number = 40;

    @property
    stoneHeight: number = 36;

    start() {
        this.generateStones();
    }

    /**
     * 生成一行石头精灵
     */
    generateStones() {
        // 清除现有的子节点（如果需要）
        // this.node.removeAllChildren();

        // 第一个石头从 x=0 开始
        const startX = 0;

        for (let i = 0; i < this.stoneCount; i++) {
            // 创建新节点
            const stoneNode = new Node(`Stone_${i}`);

            // 添加 UITransform 组件
            const uiTransform = stoneNode.addComponent(UITransform);
            uiTransform.setContentSize(this.stoneWidth, this.stoneHeight);

            // 添加 Sprite 组件
            const sprite = stoneNode.addComponent(Sprite);
            sprite.spriteFrame = this.stoneSpriteFrame;
            sprite.sizeMode = Sprite.SizeMode.CUSTOM;

            // 设置位置
            stoneNode.setPosition(startX + i * this.spacing, 0, 0);

            // 添加到当前节点
            this.node.addChild(stoneNode);
        }

        console.log(`Generated ${this.stoneCount} stones in a row`);
    }
}
