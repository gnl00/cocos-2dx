import { _decorator, Component, Node, Sprite, SpriteFrame, UITransform, Vec3, tween, Tween } from 'cc';
const { ccclass, property } = _decorator;

/**
 * Block 状态枚举
 */
enum BlockState {
    IDLE = 'idle',
    REST = 'rest',
    FALL = 'fall'
}

@ccclass('BlockController')
export class BlockController extends Component {

    // Block 各状态的 SpriteFrame
    @property(SpriteFrame)
    idleSprite: SpriteFrame = null;

    @property(SpriteFrame)
    restSprite: SpriteFrame = null;

    @property(SpriteFrame)
    fallSprite: SpriteFrame = null;

    // 被撞击效果参数
    @property
    bounceHeight: number = 20; // 被顶起的高度（首次撞击）

    @property
    smallBounceHeight: number = 8; // 小幅弹起高度（后续撞击）

    @property
    bounceDuration: number = 0.2; // 弹起动画持续时间（秒）

    @property
    fallDelay: number = 0.2; // 转换到 fall 状态的延迟（秒）

    // 玩家引用
    @property(Node)
    playerNode: Node = null; // 玩家节点引用

    // 游戏管理器引用
    @property(Node)
    gameManagerNode: Node = null; // GameManager 节点引用

    // 私有变量
    private sprite: Sprite = null;
    private currentState: BlockState = BlockState.IDLE;
    private originalPosition: Vec3 = new Vec3();
    private isHit: boolean = false;
    private playerHalfHeight: number = 0;
    private playerHalfWidth: number = 0;
    private hasNotifiedGameManager: boolean = false; // 是否已通知 GameManager

    start() {
        // 获取或添加 Sprite 组件
        this.sprite = this.node.getComponent(Sprite);
        if (!this.sprite) {
            this.sprite = this.node.addComponent(Sprite);
        }

        // 添加 UITransform 组件（如果没有）
        if (!this.node.getComponent(UITransform)) {
            this.node.addComponent(UITransform);
        }

        // 保存初始位置
        this.originalPosition.set(this.node.position);

        // 直接设置初始 Sprite（不通过 changeState，避免状态检查导致不设置）
        if (this.idleSprite && this.sprite) {
            this.sprite.spriteFrame = this.idleSprite;
            console.log(`Block ${this.node.name} initialized with idle sprite`);
        } else {
            console.warn(`Block ${this.node.name} missing idle sprite or sprite component!`);
        }

        // 获取玩家尺寸
        if (this.playerNode) {
            const playerTransform = this.playerNode.getComponent(UITransform);
            if (playerTransform) {
                this.playerHalfHeight = playerTransform.height / 2;
                this.playerHalfWidth = playerTransform.width / 2;
            }
        } else {
            console.warn(`Block ${this.node.name} missing player node reference!`);
        }
    }

    update(deltaTime: number) {
        this.checkPlayerCollision();
    }

    /**
     * 改变 Block 状态
     */
    private changeState(newState: BlockState) {
        if (this.currentState === newState) {
            return;
        }

        this.currentState = newState;

        // 根据状态切换 SpriteFrame
        switch (newState) {
            case BlockState.IDLE:
                if (this.idleSprite) {
                    this.sprite.spriteFrame = this.idleSprite;
                }
                break;
            case BlockState.REST:
                if (this.restSprite) {
                    this.sprite.spriteFrame = this.restSprite;
                }
                break;
            case BlockState.FALL:
                if (this.fallSprite) {
                    this.sprite.spriteFrame = this.fallSprite;
                }
                break;
        }
    }

    /**
     * 被玩家从下方撞击
     */
    public onHitFromBelow() {
        // 停止所有正在进行的动画（Cocos Creator 3.x 方式）
        Tween.stopAllByTarget(this.node);

        // 根据当前状态决定弹起高度和状态变化
        let bounceHeight = this.bounceHeight;
        let shouldChangeState = false;

        if (this.currentState === BlockState.IDLE) {
            // 首次撞击：切换到 rest 状态，大幅弹起
            this.changeState(BlockState.REST);
            bounceHeight = this.bounceHeight;
            shouldChangeState = true;
            this.isHit = true;
            console.log(`Block ${this.node.name} first hit - changing to REST state`);
        } else if (this.currentState === BlockState.REST || this.currentState === BlockState.FALL) {
            // 后续撞击：保持当前状态，小幅弹起
            bounceHeight = this.smallBounceHeight;
            console.log(`Block ${this.node.name} additional hit - small bounce`);
        }

        // 创建弹起动画
        const bounceUp = new Vec3(
            this.originalPosition.x,
            this.originalPosition.y + bounceHeight,
            this.originalPosition.z
        );

        tween(this.node)
            .to(this.bounceDuration / 2, { position: bounceUp }, { easing: 'quadOut' })
            .to(this.bounceDuration / 2, { position: this.originalPosition }, { easing: 'quadIn' })
            .call(() => {
                // 只有首次撞击才延迟转换到 fall 状态
                if (shouldChangeState) {
                    this.scheduleOnce(() => {
                        this.changeState(BlockState.FALL);
                    }, this.fallDelay);
                }
            })
            .start();
    }

    /**
     * 重置 Block 到初始状态
     */
    public reset() {
        this.isHit = false;
        Tween.stopAllByTarget(this.node);
        this.node.setPosition(this.originalPosition);
        this.changeState(BlockState.IDLE);
    }

    /**
     * 检测是否与指定节点发生碰撞
     */
    public checkCollision(otherNode: Node): boolean {
        const thisTransform = this.node.getComponent(UITransform);
        const otherTransform = otherNode.getComponent(UITransform);

        if (!thisTransform || !otherTransform) {
            return false;
        }

        // 获取世界坐标
        const thisWorldPos = this.node.worldPosition;
        const otherWorldPos = otherNode.worldPosition;

        // 计算边界
        const thisHalfWidth = thisTransform.width / 2;
        const thisHalfHeight = thisTransform.height / 2;
        const otherHalfWidth = otherTransform.width / 2;
        const otherHalfHeight = otherTransform.height / 2;

        // AABB 碰撞检测
        const collisionX = Math.abs(thisWorldPos.x - otherWorldPos.x) < (thisHalfWidth + otherHalfWidth);
        const collisionY = Math.abs(thisWorldPos.y - otherWorldPos.y) < (thisHalfHeight + otherHalfHeight);

        return collisionX && collisionY;
    }

    /**
     * 获取 Block 底部的世界坐标 Y 值
     */
    public getBottomY(): number {
        const transform = this.node.getComponent(UITransform);
        if (transform) {
            return this.node.worldPosition.y - transform.height / 2;
        }
        return this.node.worldPosition.y;
    }

    /**
     * 检测与玩家的碰撞
     */
    private checkPlayerCollision() {
        if (!this.playerNode) {
            return;
        }

        // 获取玩家的速度（判断是否向上移动）
        const playerController = this.playerNode.getComponent('PlayerController');
        if (!playerController || typeof playerController.getVelocityY !== 'function') {
            return;
        }

        const playerVelocityY = playerController.getVelocityY();

        // 只有玩家向上移动时才检测从下方撞击
        if (playerVelocityY <= 0) {
            return;
        }

        // 获取玩家的世界坐标
        const playerWorldPos = this.playerNode.worldPosition;
        const playerTopY = playerWorldPos.y + this.playerHalfHeight;
        const playerLeftX = playerWorldPos.x - this.playerHalfWidth;
        const playerRightX = playerWorldPos.x + this.playerHalfWidth;

        // 获取 Block 的世界坐标和尺寸
        const blockTransform = this.node.getComponent(UITransform);
        if (!blockTransform) {
            return;
        }

        const blockWorldPos = this.node.worldPosition;
        const blockHalfWidth = blockTransform.width / 2;
        const blockHalfHeight = blockTransform.height / 2;
        const blockBottomY = blockWorldPos.y - blockHalfHeight;
        const blockLeftX = blockWorldPos.x - blockHalfWidth;
        const blockRightX = blockWorldPos.x + blockHalfWidth;

        // 检测水平方向是否重叠，并要求最小重叠值
        const minOverlapRequired = 15; // 要求至少 15 像素的重叠

        // 计算实际重叠区域
        const overlapLeft = Math.max(playerLeftX, blockLeftX);
        const overlapRight = Math.min(playerRightX, blockRightX);
        const overlapWidth = overlapRight - overlapLeft;

        // 只有重叠宽度大于最小要求时才算碰撞
        const collisionX = overlapWidth > minOverlapRequired;

        if (collisionX) {
            const distanceToBlockBottom = Math.abs(playerTopY - blockBottomY);

            // 玩家头部接近 Block 底部（从下方撞击）
            if (playerTopY <= blockBottomY + 5 && distanceToBlockBottom < 30) {
                // 触发 Block 的撞击动画
                this.onHitFromBelow();

                // 通知 Player 停止向上移动（Block 阻挡）
                if (typeof playerController.onBlockedByObstacle === 'function') {
                    playerController.onBlockedByObstacle(blockBottomY);
                }

                console.log(`✓ Block ${this.node.name} hit by player from below! (overlap: ${overlapWidth.toFixed(1)}px)`);
            }
        }
    }

    /**
     * 获取 Block 顶部的世界坐标 Y 值（供 PlayerController 使用）
     */
    public getTopY(): number {
        const transform = this.node.getComponent(UITransform);
        if (transform) {
            return this.node.worldPosition.y + transform.height / 2;
        }
        return this.node.worldPosition.y;
    }

    /**
     * 检测玩家是否可以站在这个 Block 上
     */
    public canPlayerStandOn(playerBottomY: number, playerLeftX: number, playerRightX: number): boolean {
        const blockTransform = this.node.getComponent(UITransform);
        if (!blockTransform) {
            return false;
        }

        const blockWorldPos = this.node.worldPosition;
        const blockHalfWidth = blockTransform.width / 2;
        const blockTopY = this.getTopY();
        const blockLeftX = blockWorldPos.x - blockHalfWidth;
        const blockRightX = blockWorldPos.x + blockHalfWidth;

        // 计算玩家中心点的 X 坐标
        const playerCenterX = (playerLeftX + playerRightX) / 2;

        // 检测玩家中心点是否在 Block 的水平范围内
        const centerOnBlock = playerCenterX >= blockLeftX && playerCenterX <= blockRightX;

        // 检测玩家底部是否在 Block 顶部附近（容差 10 像素）
        const distanceToTop = Math.abs(playerBottomY - blockTopY);
        const verticalAligned = distanceToTop < 10;

        return centerOnBlock && verticalAligned;
    }

    /**
     * 获取当前状态
     */
    public getCurrentState(): BlockState {
        return this.currentState;
    }
}
