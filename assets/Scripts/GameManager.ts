import { _decorator, Component, Node, Label, UITransform } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('GameManager')
export class GameManager extends Component {

    @property(Node)
    playerNode: Node = null; // 玩家节点

    @property(Node)
    blockContainer: Node = null; // Block 容器

    @property(Node)
    gameOverPanel: Node = null; // 游戏结束弹窗

    @property(Node)
    canvasNode: Node = null; // Canvas 节点

    private totalBlocks: number = 0; // 总 Block 数量
    private isGameOver: boolean = false;

    start() {
        // 统计总 Block 数量
        if (this.blockContainer) {
            this.totalBlocks = this.blockContainer.children.length;
            console.log(`Game started! Total blocks: ${this.totalBlocks}`);
        }

        // 隐藏游戏结束弹窗
        if (this.gameOverPanel) {
            this.gameOverPanel.active = false;
        }
    }

    update(deltaTime: number) {
        if (this.isGameOver) {
            return;
        }

        this.checkGameOverConditions();
    }

    /**
     * 检查游戏结束条件
     */
    private checkGameOverConditions() {
        if (!this.playerNode || !this.canvasNode || !this.blockContainer) {
            return;
        }

        // 条件 1：检查所有 Block 是否都被撞击过（状态不是 IDLE）
        const allBlocksHit = this.checkAllBlocksHit();

        // 条件 2：玩家走出屏幕右边
        const playerOutOfBounds = this.isPlayerOutOfRightBound();

        // 调试日志：显示当前状态
        if (allBlocksHit && !playerOutOfBounds) {
            const hitCount = this.getHitBlockCount();
            console.log(`All blocks hit (${hitCount}/${this.totalBlocks})! Waiting for player to reach the end...`);
        }

        // 两个条件都满足时游戏结束
        if (allBlocksHit && playerOutOfBounds) {
            this.triggerGameOver();
        }
    }

    /**
     * 检查所有 Block 是否都被撞击过
     */
    private checkAllBlocksHit(): boolean {
        if (!this.blockContainer || this.totalBlocks === 0) {
            return false;
        }

        let hitCount = 0;

        for (const blockNode of this.blockContainer.children) {
            const blockController = blockNode.getComponent('BlockController');
            if (blockController && typeof blockController.getCurrentState === 'function') {
                const state = blockController.getCurrentState();
                // 只要状态不是 IDLE，就说明被撞击过
                if (state !== 'idle') {
                    hitCount++;
                }
            }
        }

        return hitCount >= this.totalBlocks;
    }

    /**
     * 检测玩家是否走出屏幕右边
     */
    private isPlayerOutOfRightBound(): boolean {
        const playerWorldPos = this.playerNode.worldPosition;
        const canvasTransform = this.canvasNode.getComponent(UITransform);

        if (!canvasTransform) {
            return false;
        }

        const canvasWidth = canvasTransform.width;
        const canvasWorldPos = this.canvasNode.worldPosition;

        // 计算屏幕右边界的世界坐标
        const rightBound = canvasWorldPos.x + canvasWidth / 2;

        // 玩家的 X 坐标超过屏幕右边界
        const isOut = playerWorldPos.x > rightBound;

        // 调试日志
        if (isOut) {
            console.log(`Player out of bounds! Player X: ${playerWorldPos.x.toFixed(1)}, Right bound: ${rightBound.toFixed(1)}`);
        }

        return isOut;
    }

    /**
     * 触发游戏结束
     */
    private triggerGameOver() {
        if (this.isGameOver) {
            return;
        }

        this.isGameOver = true;

        console.log('🎉 Game Over! All blocks hit and player reached the end!');

        // 显示游戏结束弹窗
        if (this.gameOverPanel) {
            this.gameOverPanel.active = true;

            // 更新弹窗文本
            const messageLabel = this.gameOverPanel.getComponentInChildren(Label);
            if (messageLabel) {
                messageLabel.string = `恭喜通关！\n\n撞击了 ${this.totalBlocks} 个方块`;
            }
        }

        // 可以在这里添加其他游戏结束逻辑
        // 例如：停止玩家移动、播放音效、显示分数等
    }

    /**
     * 重新开始游戏
     */
    public restartGame() {
        // 重置状态
        this.isGameOver = false;

        // 隐藏游戏结束弹窗
        if (this.gameOverPanel) {
            this.gameOverPanel.active = false;
        }

        // 重置所有 Block
        if (this.blockContainer) {
            for (const blockNode of this.blockContainer.children) {
                const blockController = blockNode.getComponent('BlockController');
                if (blockController && typeof blockController.reset === 'function') {
                    blockController.reset();
                }
            }
        }

        // 重置玩家位置（可选）
        // 这里可以添加重置玩家位置的逻辑

        console.log('Game restarted!');
    }

    /**
     * 获取游戏进度
     */
    public getProgress(): { hit: number; total: number; percentage: number } {
        const hitCount = this.getHitBlockCount();
        const percentage = this.totalBlocks > 0 ? (hitCount / this.totalBlocks) * 100 : 0;
        return {
            hit: hitCount,
            total: this.totalBlocks,
            percentage: Math.round(percentage)
        };
    }

    /**
     * 获取已撞击的 Block 数量
     */
    private getHitBlockCount(): number {
        if (!this.blockContainer) {
            return 0;
        }

        let hitCount = 0;
        for (const blockNode of this.blockContainer.children) {
            const blockController = blockNode.getComponent('BlockController');
            if (blockController && typeof blockController.getCurrentState === 'function') {
                const state = blockController.getCurrentState();
                if (state !== 'idle') {
                    hitCount++;
                }
            }
        }
        return hitCount;
    }
}
