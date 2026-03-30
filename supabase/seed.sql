with seed_foods(name, unit, calories, protein, carbs, fat, is_favorite) as (
  values
    ('米饭', '100g', 116, 2.6, 25.9, 0.3, false),
    ('面条', '100g', 138, 4.5, 27.0, 1.4, false),
    ('鸡蛋', '1个', 78, 6.3, 0.6, 5.3, false),
    ('牛奶', '250ml', 150, 8.0, 12.0, 8.0, false),
    ('燕麦', '50g', 190, 6.7, 31.0, 3.8, false),
    ('面包', '2片', 160, 6.0, 28.0, 2.6, false),
    ('花生酱', '1勺', 95, 4.0, 3.0, 8.0, false),
    ('鸡胸肉', '100g', 133, 24.0, 0.0, 2.6, false),
    ('牛肉', '100g', 220, 20.0, 1.0, 15.0, false),
    ('猪肉', '100g', 242, 17.0, 0.0, 19.0, false),
    ('肥牛', '100g', 310, 14.0, 1.0, 28.0, false),
    ('兰州牛肉面', '1碗', 560, 24.0, 72.0, 18.0, false),
    ('麻辣烫土豆片', '100g', 92, 2.0, 21.0, 0.2, false),
    ('麻辣烫宽粉', '100g', 337, 0.5, 84.0, 0.2, false),
    ('麻辣烫午餐肉', '2片', 110, 4.0, 2.0, 9.0, false),
    ('鹌鹑蛋', '5个', 80, 6.5, 1.0, 5.5, false),
    ('油面筋', '50g', 245, 11.0, 18.0, 14.0, false),
    ('菠菜', '100g', 28, 2.9, 4.5, 0.3, false),
    ('罗森饭团', '1个', 220, 6.0, 38.0, 4.5, false),
    ('罗森即食鸡胸肉', '1袋', 115, 24.0, 2.0, 1.0, false),
    ('常见酸奶', '1杯', 135, 5.0, 18.0, 4.0, false),
    ('香蕉', '1根', 105, 1.3, 27.0, 0.3, false),
    ('坚果', '30g', 180, 5.0, 6.0, 15.0, false),
    ('蛋白粉', '1勺', 120, 24.0, 3.0, 1.5, false),
    ('奶酪片', '2片', 120, 7.0, 2.0, 10.0, false)
)
insert into public.food_items (user_id, name, unit, calories, protein, carbs, fat, is_favorite)
select
  null,
  seed_foods.name,
  seed_foods.unit,
  seed_foods.calories,
  seed_foods.protein,
  seed_foods.carbs,
  seed_foods.fat,
  seed_foods.is_favorite
from seed_foods
where not exists (
  select 1
  from public.food_items existing
  where existing.user_id is null
    and lower(existing.name) = lower(seed_foods.name)
    and lower(existing.unit) = lower(seed_foods.unit)
);
