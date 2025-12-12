import { _decorator, Component, Node, SpriteFrame, UITransform } from 'cc';
import { BlockController } from './BlockController';
const { ccclass, property } = _decorator;

@ccclass('BlockGenerator')
export class BlockGenerator extends Component {

    @property(SpriteFrame)
    idleSprite: SpriteFrame = null;

    @property(SpriteFrame)
    restSprite: SpriteFrame = null;

    @property(SpriteFrame)
    fallSprite: SpriteFrame = null;

    @property
    blockCount: number = 3; // 生成 Block 的数量

    @property
    startX: number = 0; // 第一个 Block 的 X 坐标

    @property
    spacing: number = 150; // Block 之间的间距

    @property
    yPosition: number = 100; // Block 的 Y 坐标（相对于玩家头顶的高度）

    @property
    blockWidth: number = 70; // Block 宽度

    @property
    blockHeight: number = 70; // Block 高度

    @property(Node)
    playerNode: Node = null; // 玩家节点引用

    start() {
        this.generateBlocks();
    }

    /**
     * 生成 Block 节点
     */
    generateBlocks() {
        if (!this.idleSprite || !this.restSprite || !this.fallSprite) {
            console.error('Block sprites not assigned! Please assign idle, rest, and fall sprites.');
            return;
        }

        // 清除现有的子节点（如果需要重新生成）
        // this.node.removeAllChildren();

        for (let i = 0; i < this.blockCount; i++) {
            // 创建 Block 节点
            const blockNode = new Node(`Block_${i}`);

            // 添加 UITransform 组件
            const uiTransform = blockNode.addComponent(UITransform);
            uiTransform.setContentSize(this.blockWidth, this.blockHeight);

            // 添加 BlockController 组件
            const blockController = blockNode.addComponent(BlockController);
            blockController.idleSprite = this.idleSprite;
            blockController.restSprite = this.restSprite;
            blockController.fallSprite = this.fallSprite;
            blockController.playerNode = this.playerNode; // 设置玩家引用

            // 设置位置
            const xPos = this.startX + i * this.spacing;
            blockNode.setPosition(xPos, this.yPosition, 0);

            // 添加到当前节点
            this.node.addChild(blockNode);

            console.log(`Generated Block_${i} at position (${xPos}, ${this.yPosition})`);
        }

        console.log(`✓ Generated ${this.blockCount} blocks successfully!`);
    }

    /**
     * 清除所有 Block
     */
    clearBlocks() {
        this.node.removeAllChildren();
        console.log('All blocks cleared');
    }

    /**
     * 重新生成 Block
     */
    regenerateBlocks() {
        this.clearBlocks();
        this.generateBlocks();
    }
}
