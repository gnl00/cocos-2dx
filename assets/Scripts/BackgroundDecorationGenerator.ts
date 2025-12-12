import { _decorator, Component, Node, Sprite, SpriteFrame, UITransform, randomRangeInt, randomRange, view } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('BackgroundDecorationGenerator')
export class BackgroundDecorationGenerator extends Component {

    @property([SpriteFrame])
    decorationSprites: SpriteFrame[] = [];

    @property
    decorationCount: number = 8; // 生成装饰物的数量

    @property
    useFullScreenWidth: boolean = true; // 是否使用全屏宽度

    @property
    minX: number = 0; // 生成区域的最小 X 坐标（当 useFullScreenWidth 为 false 时使用）

    @property
    maxX: number = 800; // 生成区域的最大 X 坐标（当 useFullScreenWidth 为 false 时使用）

    @property
    yPosition: number = 0; // 所有装饰元素的统一 Y 坐标（水平线）

    @property
    minScale: number = 0.5; // 最小缩放比例

    @property
    maxScale: number = 1.5; // 最大缩放比例

    start() {
        this.generateDecorations();
    }

    /**
     * 随机生成背景装饰元素
     */
    generateDecorations() {
        if (this.decorationSprites.length === 0) {
            console.warn('No decoration sprites assigned!');
            return;
        }

        // 计算生成范围
        let minX = this.minX;
        let maxX = this.maxX;

        if (this.useFullScreenWidth) {
            // 获取 Canvas 的 UITransform
            const canvas = this.node.parent;
            if (canvas) {
                const canvasTransform = canvas.getComponent(UITransform);
                if (canvasTransform) {
                    const canvasWidth = canvasTransform.width;
                    // 从屏幕左边缘到右边缘（相对于 Canvas 中心的坐标）
                    minX = -canvasWidth / 2;
                    maxX = canvasWidth / 2;
                }
            }
        }

        for (let i = 0; i < this.decorationCount; i++) {
            // 随机选择一个装饰图片
            const randomIndex = randomRangeInt(0, this.decorationSprites.length);
            const spriteFrame = this.decorationSprites[randomIndex];

            // 创建新节点
            const decorationNode = new Node(`Decoration_${i}`);

            // 添加 UITransform 组件
            const uiTransform = decorationNode.addComponent(UITransform);
            // 设置锚点为底部中心 (0.5, 0)，这样缩放时底部位置保持不变
            uiTransform.setAnchorPoint(0.5, 0);

            // 添加 Sprite 组件
            const sprite = decorationNode.addComponent(Sprite);
            sprite.spriteFrame = spriteFrame;
            sprite.sizeMode = Sprite.SizeMode.TRIMMED; // 保持原始大小

            // 随机缩放（在设置位置之前应用缩放）
            const randomScale = randomRange(this.minScale, this.maxScale);
            decorationNode.setScale(randomScale, randomScale, 1);

            // 随机位置（X轴随机，Y轴固定在水平线上）
            // 由于锚点在底部，yPosition 就是所有元素底部对齐的基准线
            const randomX = randomRange(minX, maxX);
            decorationNode.setPosition(randomX, this.yPosition, 0);

            // 添加到当前节点
            this.node.addChild(decorationNode);
        }

        console.log(`Generated ${this.decorationCount} background decorations from X: ${minX} to ${maxX}`);
    }
}
