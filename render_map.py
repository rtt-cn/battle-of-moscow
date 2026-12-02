import json
import math
from PIL import Image, ImageDraw

# 读取JSON数据
with open('mainmap.json', 'r', encoding='utf-8-sig') as f:
    data = json.load(f)

# 配置参数
hex_type = data['hexType']  # flat-top
base_radius = data['baseRadius']
g_off_x = data['gOffX']
g_off_y = data['gOffY']
tiles = data['tiles']
edges = data.get('edges', [])  # 获取边缘地形数据

# 地形颜色映射
terrain_colors = {
    'flat': '#C8B88A',      # 平原 - 浅棕色
    'forest': '#4A7C59',    # 森林 - 深绿色
    'wetland': '#6B9B7A',   # 湿地 - 浅绿色
    'hill': '#8B7355',      # 丘陵 - 棕色
    'mountain': '#6B5D52',  # 山地 - 深棕色
    'water': '#4A90A4',     # 水域 - 蓝色
    'road': '#A0826D',      # 道路 - 褐色
    'city': '#D4A574',      # 城市 - 橙棕色
    'town': '#C9A882',      # 小镇 - 浅橙色
}

# 边缘地形样式
edge_styles = {
    'river': {'color': '#4A90A4', 'width': 3},      # 河流 - 蓝色
    'lake': {'color': '#5BA3B8', 'width': 4},       # 湖泊 - 浅蓝色
    'road1': {'color': '#8B7355', 'width': 2},      # 道路1 - 褐色
    'road2': {'color': '#A0826D', 'width': 2},      # 道路2 - 浅褐色
    'railway': {'color': '#4A4A4A', 'width': 2},    # 铁路 - 深灰色
}

# 计算平顶六边形的顶点
def hexagon_points(cx, cy, radius):
    """计算平顶六边形的6个顶点"""
    points = []
    for i in range(6):
        angle = math.pi / 180 * (60 * i)  # 平顶六边形从0度开始
        x = cx + radius * math.cos(angle)
        y = cy + radius * math.sin(angle)
        points.append((x, y))
    return points

# 六边形坐标转换为像素坐标（平顶六边形）
def hex_to_pixel(q, r, radius, off_x, off_y):
    """将六边形坐标(q, r)转换为像素坐标"""
    # 平顶六边形的坐标转换
    x = radius * (3/2 * q) + off_x
    y = radius * (math.sqrt(3)/2 * q + math.sqrt(3) * r) + off_y
    return x, y

# 解析边缘坐标
def parse_edge_coords(edge_str):
    """解析边缘坐标字符串 'q1,r1|q2,r2'"""
    parts = edge_str.split('|')
    q1, r1 = map(int, parts[0].split(','))
    q2, r2 = map(int, parts[1].split(','))
    return (q1, r1), (q2, r2)

# 计算画布大小
min_x, max_x = float('inf'), float('-inf')
min_y, max_y = float('inf'), float('-inf')

for tile in tiles:
    q, r = tile['q'], tile['r']
    cx, cy = hex_to_pixel(q, r, base_radius, g_off_x, g_off_y)
    min_x = min(min_x, cx - base_radius)
    max_x = max(max_x, cx + base_radius)
    min_y = min(min_y, cy - base_radius)
    max_y = max(max_y, cy + base_radius)

# 添加边距
margin = 50
width = int(max_x - min_x + 2 * margin)
height = int(max_y - min_y + 2 * margin)

# 创建图像
img = Image.new('RGB', (width, height), '#E8E4D8')
draw = ImageDraw.Draw(img)

# 绘制每个六边形
for tile in tiles:
    q, r = tile['q'], tile['r']
    layers = tile.get('layers', [])

    # 获取主地形类型（第一个图层）
    terrain = layers[0] if layers else 'flat'
    color = terrain_colors.get(terrain, '#CCCCCC')

    # 计算中心点
    cx, cy = hex_to_pixel(q, r, base_radius, g_off_x, g_off_y)

    # 调整坐标（减去最小值，加上边距）
    cx = cx - min_x + margin
    cy = cy - min_y + margin

    # 获取六边形顶点
    points = hexagon_points(cx, cy, base_radius * 0.95)  # 稍微缩小一点，留出间隙

    # 绘制六边形
    draw.polygon(points, fill=color, outline='#2C2416', width=2)

# 绘制边缘地形（河流、道路、铁路等）
for edge in edges:
    edge_str, edge_types = edge
    (q1, r1), (q2, r2) = parse_edge_coords(edge_str)

    # 计算两个六边形的中心点
    cx1, cy1 = hex_to_pixel(q1, r1, base_radius, g_off_x, g_off_y)
    cx2, cy2 = hex_to_pixel(q2, r2, base_radius, g_off_x, g_off_y)

    # 调整坐标
    cx1 = cx1 - min_x + margin
    cy1 = cy1 - min_y + margin
    cx2 = cx2 - min_x + margin
    cy2 = cy2 - min_y + margin

    # 绘制每种边缘地形类型
    for edge_type in edge_types:
        if edge_type in edge_styles:
            style = edge_styles[edge_type]
            draw.line([(cx1, cy1), (cx2, cy2)], fill=style['color'], width=style['width'])

# 保存图像
img.save('mainmap_preview.png', 'PNG')
print(f"地图已渲染完成！")
print(f"图像尺寸: {width}x{height}")
print(f"六边形数量: {len(tiles)}")
print(f"保存为: mainmap_preview.png")
