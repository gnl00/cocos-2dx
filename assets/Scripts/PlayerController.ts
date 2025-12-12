import { _decorator, Component, Node, Sprite, SpriteFrame, UITransform, input, Input, KeyCode, Vec3 } from 'cc';
const { ccclass, property } = _decorator;

/**
 * 角色状态枚举
 */
enum CharacterState {
    IDLE = 'idle',
    WALK = 'walk',
    JUMP = 'jump',
    DUCK = 'duck',
    CLIMB = 'climb',
    HIT = 'hit',
    FRONT = 'front'
}

@ccclass('PlayerController')
export class PlayerController extends Component {

    // 角色各状态的 SpriteFrame
    @property(SpriteFrame)
    idleSprite: SpriteFrame = null;

    @property(SpriteFrame)
    jumpSprite: SpriteFrame = null;

    @property(SpriteFrame)
    duckSprite: SpriteFrame = null;

    @property(SpriteFrame)
    hitSprite: SpriteFrame = null;

    @property(SpriteFrame)
    frontSprite: SpriteFrame = null;

    @property([SpriteFrame])
    walkSprites: SpriteFrame[] = []; // walk_a, walk_b

    @property([SpriteFrame])
    climbSprites: SpriteFrame[] = []; // climb_a, climb_b

    // 移动参数
    @property
    moveSpeed: number = 200; // 移动速度（像素/秒）

    @property
    jumpForce: number = 500; // 跳跃力度

    @property
    runningJumpForce: number = 1000; // 助跑跳跃力度（更高）

    @property
    runningJumpSpeedBoost: number = 1.5; // 助跑跳跃水平速度倍数

    @property
    doubleJumpForce: number = 600; // 二段跳力度（可以设置得更高）

    @property
    gravity: number = -1000; // 重力加速度

    @property
    doubleClickInterval: number = 0.3; // 双击检测时间间隔（秒）

    // 动画参数
    @property
    walkAnimSpeed: number = 0.15; // 行走动画切换间隔（秒）

    // 平台引用
    @property(Node)
    platformNode: Node = null; // StoneContainer 节点引用

    // Block 容器引用
    @property(Node)
    blockContainer: Node = null; // BlockContainer 节点引用

    // 私有变量
    private sprite: Sprite = null;
    private currentState: CharacterState = CharacterState.IDLE;
    private velocity: Vec3 = new Vec3(0, 0, 0);
    private isGrounded: boolean = true;
    private walkAnimTimer: number = 0;
    private walkFrameIndex: number = 0;
    private facingRight: boolean = true;
    private platformY: number = 0; // 平台的 Y 坐标
    private playerHalfHeight: number = 0; // 角色高度的一半
    private playerHalfWidth: number = 0; // 角色宽度的一半

    // 双击检测相关
    private lastUpKeyPressTime: number = 0; // 上次按下上箭头的时间
    private canDoubleJump: boolean = false; // 是否可以进行二段跳
    private hasDoubleJumped: boolean = false; // 是否已经使用了二段跳

    /**
     * 获取玩家当前的垂直速度（供 Block 检测使用）
     */
    public getVelocityY(): number {
        return this.velocity.y;
    }

    /**
     * 被障碍物阻挡时的回调（由 Block 等障碍物调用）
     * @param obstacleBottomY 障碍物底部的世界坐标 Y 值
     */
    public onBlockedByObstacle(obstacleBottomY: number): void {
        // 停止向上移动
        this.velocity.y = 0;

        // 将玩家头部定位在障碍物底部下方
        const targetWorldY = obstacleBottomY - this.playerHalfHeight;

        if (this.node.parent) {
            const parentWorldPos = this.node.parent.worldPosition;
            const localY = targetWorldY - parentWorldPos.y;
            this.node.setPosition(this.node.position.x, localY, 0);
        } else {
            this.node.setPosition(this.node.position.x, targetWorldY, 0);
        }

        console.log(`Player blocked by obstacle at Y=${obstacleBottomY.toFixed(1)}`);
    }

    // 输入状态
    private moveLeft: boolean = false;
    private moveRight: boolean = false;
    private jumpPressed: boolean = false;
    private duckPressed: boolean = false;

    start() {
        // 获取或添加 Sprite 组件
        this.sprite = this.node.getComponent(Sprite);
        if (!this.sprite) {
            this.sprite = this.node.addComponent(Sprite);
        }

        // 添加 UITransform 组件（如果没有）
        const uiTransform = this.node.getComponent(UITransform);
        if (!uiTransform) {
            this.node.addComponent(UITransform);
        }

        // 设置初始 Sprite（直接设置，不通过 changeState）
        if (this.idleSprite) {
            this.sprite.spriteFrame = this.idleSprite;
        }

        // 计算角色尺寸的一半（用于碰撞检测）
        const playerTransform = this.node.getComponent(UITransform);
        if (playerTransform) {
            this.playerHalfHeight = playerTransform.height / 2;
            this.playerHalfWidth = playerTransform.width / 2;
        }

        // 获取平台的世界坐标 Y 值
        if (this.platformNode) {
            const platformWorldPos = this.platformNode.worldPosition;
            this.platformY = platformWorldPos.y;

            // 获取平台的高度（石头的高度）
            const firstStone = this.platformNode.children[0];
            if (firstStone) {
                const stoneTransform = firstStone.getComponent(UITransform);
                if (stoneTransform) {
                    // 平台顶部 = 平台 Y 坐标 + 石头高度的一半
                    this.platformY += stoneTransform.height / 2;
                }
            }

            console.log(`Platform Y position: ${this.platformY}`);
        } else {
            console.warn('Platform node not assigned! Player will fall indefinitely.');
        }

        // 注册输入事件
        input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
    }

    onDestroy() {
        // 取消输入事件监听
        input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.off(Input.EventType.KEY_UP, this.onKeyUp, this);
    }

    update(deltaTime: number) {
        this.handleInput();
        this.updatePhysics(deltaTime);
        this.updateAnimation(deltaTime);
        this.updatePosition(deltaTime);
    }

    /**
     * 处理输入
     */
    private handleInput() {
        // 根据输入状态更新角色状态
        if (this.duckPressed && this.isGrounded) {
            this.changeState(CharacterState.DUCK);
        } else if (!this.isGrounded) {
            this.changeState(CharacterState.JUMP);
        } else if (this.moveLeft || this.moveRight) {
            this.changeState(CharacterState.WALK);
        } else {
            this.changeState(CharacterState.IDLE);
        }

        // 标记是否刚刚进行了助跑跳跃（用于防止水平速度被覆盖）
        let justPerformedRunningJump = false;

        // 处理跳跃和二段跳
        if (this.jumpPressed) {
            if (this.isGrounded) {
                // 检测是否在移动中（助跑跳跃）
                const isRunning = this.moveLeft || this.moveRight;

                if (isRunning) {
                    // 助跑跳跃：更高的跳跃力度
                    this.velocity.y = this.runningJumpForce;

                    // 助跑跳跃：增加水平速度
                    if (this.moveLeft) {
                        this.velocity.x = -this.moveSpeed * this.runningJumpSpeedBoost;
                    } else if (this.moveRight) {
                        this.velocity.x = this.moveSpeed * this.runningJumpSpeedBoost;
                    }

                    justPerformedRunningJump = true;
                    console.log(`Running jump! velocity.y=${this.velocity.y}, velocity.x=${this.velocity.x}`);
                } else {
                    // 普通跳跃（站立跳）
                    this.velocity.y = this.jumpForce;
                    console.log(`Normal jump! velocity.y=${this.velocity.y}`);
                }

                this.isGrounded = false;
                this.canDoubleJump = true; // 离地后可以进行二段跳
                this.hasDoubleJumped = false; // 重置二段跳状态
                this.jumpPressed = false;
            } else if (this.canDoubleJump && !this.hasDoubleJumped) {
                // 二段跳（在空中且还没有使用过二段跳）
                this.velocity.y = this.doubleJumpForce;
                this.hasDoubleJumped = true;
                this.jumpPressed = false;
                console.log(`Double jump! velocity.y=${this.velocity.y}`);
            } else {
                this.jumpPressed = false;
            }
        }

        // 处理水平移动（如果刚刚进行了助跑跳跃，跳过这一帧的水平速度更新）
        if (!justPerformedRunningJump) {
            if (this.isGrounded || Math.abs(this.velocity.x) <= this.moveSpeed) {
                if (this.moveLeft) {
                    this.velocity.x = -this.moveSpeed;
                    if (this.facingRight) {
                        this.flipCharacter();
                    }
                } else if (this.moveRight) {
                    this.velocity.x = this.moveSpeed;
                    if (!this.facingRight) {
                        this.flipCharacter();
                    }
                } else if (this.isGrounded) {
                    // 只在地面上才停止水平移动
                    this.velocity.x = 0;
                }
            } else {
                // 在空中且有助跑加速度时，只更新方向，不改变速度
                if (this.moveLeft && this.facingRight) {
                    this.flipCharacter();
                } else if (this.moveRight && !this.facingRight) {
                    this.flipCharacter();
                }
            }
        } else {
            // 刚刚进行了助跑跳跃，只更新朝向，不改变速度
            if (this.moveLeft && this.facingRight) {
                this.flipCharacter();
            } else if (this.moveRight && !this.facingRight) {
                this.flipCharacter();
            }
        }
    }

    /**
     * 更新物理状态
     */
    private updatePhysics(deltaTime: number) {
        // 应用重力
        if (!this.isGrounded) {
            this.velocity.y += this.gravity * deltaTime;
        }

        // 获取角色的世界坐标
        const playerWorldPos = this.node.worldPosition;
        const playerBottomY = playerWorldPos.y - this.playerHalfHeight;
        const playerLeftX = playerWorldPos.x - this.playerHalfWidth;
        const playerRightX = playerWorldPos.x + this.playerHalfWidth;

        let landedOnPlatform = false;
        let targetPlatformY = this.platformY;

        // 检测是否在 Block 上（向下移动或静止时）
        if (this.blockContainer && this.velocity.y <= 0) {
            for (const blockNode of this.blockContainer.children) {
                const blockController = blockNode.getComponent('BlockController');
                if (blockController && typeof blockController.canPlayerStandOn === 'function') {
                    if (blockController.canPlayerStandOn(playerBottomY, playerLeftX, playerRightX)) {
                        targetPlatformY = blockController.getTopY();
                        landedOnPlatform = true;
                        break; // 找到一个可站立的 Block 就停止
                    }
                }
            }
        }

        // 如果没有在 Block 上，检测是否在地面平台上
        if (!landedOnPlatform && this.platformNode && playerBottomY <= this.platformY && this.velocity.y <= 0) {
            landedOnPlatform = true;
            targetPlatformY = this.platformY;
        }

        // 如果找到了可站立的平台
        if (landedOnPlatform) {
            // 将角色放置在平台顶部
            const targetWorldY = targetPlatformY + this.playerHalfHeight;

            // 如果角色有父节点，需要转换为本地坐标
            if (this.node.parent) {
                const parentWorldPos = this.node.parent.worldPosition;
                const localY = targetWorldY - parentWorldPos.y;
                this.node.setPosition(this.node.position.x, localY, 0);
            } else {
                this.node.setPosition(this.node.position.x, targetWorldY, 0);
            }

            this.velocity.y = 0;
            this.isGrounded = true;
            // 落地时重置二段跳状态
            this.canDoubleJump = false;
            this.hasDoubleJumped = false;
        } else if (playerBottomY > this.platformY + 5) {
            // 角色离开所有平台（有 5 像素的容差）
            this.isGrounded = false;
        }
    }

    /**
     * 更新动画
     */
    private updateAnimation(deltaTime: number) {
        if (this.currentState === CharacterState.WALK && this.walkSprites.length > 0) {
            // 行走动画循环
            this.walkAnimTimer += deltaTime;
            if (this.walkAnimTimer >= this.walkAnimSpeed) {
                this.walkAnimTimer = 0;
                this.walkFrameIndex = (this.walkFrameIndex + 1) % this.walkSprites.length;
                this.sprite.spriteFrame = this.walkSprites[this.walkFrameIndex];
            }
        }
    }

    /**
     * 更新位置
     */
    private updatePosition(deltaTime: number) {
        const pos = this.node.position;
        this.node.setPosition(
            pos.x + this.velocity.x * deltaTime,
            pos.y + this.velocity.y * deltaTime,
            pos.z
        );
    }

    /**
     * 改变角色状态
     */
    private changeState(newState: CharacterState) {
        if (this.currentState === newState) {
            return;
        }

        this.currentState = newState;

        // 根据状态切换 SpriteFrame
        switch (newState) {
            case CharacterState.IDLE:
                if (this.idleSprite) {
                    this.sprite.spriteFrame = this.idleSprite;
                }
                break;
            case CharacterState.WALK:
                if (this.walkSprites.length > 0) {
                    this.walkFrameIndex = 0;
                    this.walkAnimTimer = 0;
                    this.sprite.spriteFrame = this.walkSprites[0];
                }
                break;
            case CharacterState.JUMP:
                if (this.jumpSprite) {
                    this.sprite.spriteFrame = this.jumpSprite;
                }
                break;
            case CharacterState.DUCK:
                if (this.duckSprite) {
                    this.sprite.spriteFrame = this.duckSprite;
                }
                break;
            case CharacterState.HIT:
                if (this.hitSprite) {
                    this.sprite.spriteFrame = this.hitSprite;
                }
                break;
            case CharacterState.FRONT:
                if (this.frontSprite) {
                    this.sprite.spriteFrame = this.frontSprite;
                }
                break;
        }
    }

    /**
     * 翻转角色方向
     */
    private flipCharacter() {
        this.facingRight = !this.facingRight;
        const scale = this.node.scale;
        this.node.setScale(-scale.x, scale.y, scale.z);
    }

    /**
     * 键盘按下事件
     */
    private onKeyDown(event: any) {
        switch (event.keyCode) {
            case KeyCode.KEY_A:
            case KeyCode.ARROW_LEFT:
                this.moveLeft = true;
                break;
            case KeyCode.KEY_D:
            case KeyCode.ARROW_RIGHT:
                this.moveRight = true;
                break;
            case KeyCode.KEY_W:
            case KeyCode.ARROW_UP:
            case KeyCode.SPACE:
                this.jumpPressed = true;
                break;
            case KeyCode.KEY_S:
            case KeyCode.ARROW_DOWN:
                this.duckPressed = true;
                break;
        }
    }

    /**
     * 键盘释放事件
     */
    private onKeyUp(event: any) {
        switch (event.keyCode) {
            case KeyCode.KEY_A:
            case KeyCode.ARROW_LEFT:
                this.moveLeft = false;
                break;
            case KeyCode.KEY_D:
            case KeyCode.ARROW_RIGHT:
                this.moveRight = false;
                break;
            case KeyCode.KEY_S:
            case KeyCode.ARROW_DOWN:
                this.duckPressed = false;
                break;
        }
    }

    /**
     * 公共方法：受到伤害
     */
    public takeDamage() {
        this.changeState(CharacterState.HIT);
        // 可以添加击退效果等
    }
}
