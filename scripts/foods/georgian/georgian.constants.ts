import type { GeorgianFood } from './georgian.types';
export const GEORGIAN_CATEGORY_SLUG = 'georgian-cuisine';
const ingredients: Record<string, [string,string,string]> = {
  "flour": [
    "169761",
    "ხორბლის ფქვილი",
    "wheat flour"
  ],
  "corn": [
    "169750",
    "სიმინდის ფქვილი",
    "cornmeal"
  ],
  "feta": [
    "173420",
    "ფეტა (იმერული ყველის ანალოგი)",
    "feta (Imeretian cheese proxy)"
  ],
  "mozz": [
    "170845",
    "მოცარელა (სულგუნის ანალოგი)",
    "mozzarella (Sulguni proxy)"
  ],
  "butter": [
    "173430",
    "კარაქი",
    "butter"
  ],
  "milk": [
    "172217",
    "რძე",
    "milk"
  ],
  "egg": [
    "171287",
    "კვერცხი",
    "egg"
  ],
  "beans": [
    "175194",
    "მოხარშული ლობიო",
    "cooked kidney beans"
  ],
  "yeast": [
    "175043",
    "საფუარი",
    "yeast"
  ],
  "salt": [
    "173468",
    "მარილი",
    "salt"
  ],
  "sugar": [
    "169655",
    "შაქარი",
    "sugar"
  ],
  "oil": [
    "171025",
    "ზეთი",
    "sunflower oil"
  ],
  "water": [
    "174158",
    "წყალი",
    "water"
  ],
  "beef": [
    "171796",
    "საქონლის ხორცი",
    "ground beef"
  ],
  "pork": [
    "@Pork, fresh, ground, raw",
    "ღორის ხორცი",
    "ground pork"
  ],
  "chicken": [
    "@Chicken, broilers or fryers, meat and skin, raw",
    "ქათამი",
    "chicken"
  ],
  "lamb": [
    "@Lamb, ground, raw",
    "ცხვრის ხორცი",
    "lamb"
  ],
  "onion": [
    "@Onions, raw",
    "ხახვი",
    "onion"
  ],
  "garlic": [
    "@Garlic, raw",
    "ნიორი",
    "garlic"
  ],
  "tomato": [
    "@Tomatoes, red, ripe, raw, year round average",
    "პომიდორი",
    "tomato"
  ],
  "potato": [
    "@Potatoes, flesh and skin, raw",
    "კარტოფილი",
    "potato"
  ],
  "walnut": [
    "@Nuts, walnuts, english",
    "ნიგოზი",
    "walnut"
  ],
  "eggplant": [
    "@Eggplant, raw",
    "ბადრიჯანი",
    "eggplant"
  ],
  "spinach": [
    "@Spinach, raw",
    "ისპანახი",
    "spinach"
  ],
  "beet": [
    "@Beets, raw",
    "ჭარხალი",
    "beet"
  ],
  "cabbage": [
    "@Cabbage, raw",
    "კომბოსტო",
    "cabbage"
  ],
  "carrot": [
    "@Carrots, raw",
    "სტაფილო",
    "carrot"
  ],
  "pepper": [
    "@Peppers, sweet, red, raw",
    "ბულგარული წიწაკა",
    "red pepper"
  ],
  "cilantro": [
    "@Coriander (cilantro) leaves, raw",
    "ქინძი",
    "cilantro"
  ],
  "parsley": [
    "@Parsley, fresh",
    "ოხრახუში",
    "parsley"
  ],
  "rice": [
    "@Rice, white, long-grain, regular, raw, unenriched",
    "ბრინჯი",
    "rice"
  ],
  "mushroom": [
    "@Mushrooms, white, raw",
    "სოკო",
    "mushroom"
  ],
  "cucumber": [
    "@Cucumber, with peel, raw",
    "კიტრი",
    "cucumber"
  ],
  "yogurt": [
    "@Yogurt, plain, whole milk",
    "იოგურტი (მაწვნის ანალოგი)",
    "yogurt (matsoni proxy)"
  ],
  "cream": [
    "@Cream, sour, cultured",
    "არაჟანი",
    "sour cream"
  ],
  "honey": [
    "@Honey",
    "თაფლი",
    "honey"
  ],
  "grape": [
    "@Grape juice, canned or bottled, unsweetened, without added ascorbic acid",
    "ყურძნის წვენი",
    "grape juice"
  ],
  "plum": [
    "@Plums, raw",
    "ქლიავი (ტყემლის ანალოგი)",
    "plum (tkemali proxy)"
  ],
  "vinegar": [
    "@Vinegar, cider",
    "ძმარი",
    "vinegar"
  ],
  "chili": [
    "@Peppers, hot chili, red, raw",
    "ცხარე წიწაკა",
    "chili"
  ],
  "dill": [
    "@Dill weed, fresh",
    "კამა",
    "dill"
  ],
  "mint": [
    "@Spearmint, fresh",
    "პიტნა",
    "mint"
  ],
  "tarragon": [
    "@Spices, tarragon, dried",
    "ტარხუნა (ხმელი)",
    "dried tarragon"
  ],
  "coriander": [
    "@Spices, coriander seed",
    "ხმელი ქინძი",
    "coriander seed"
  ],
  "hazelnut": [
    "@Nuts, hazelnuts or filberts",
    "თხილი",
    "hazelnut"
  ],
  "apple": [
    "171688",
    "ვაშლი",
    "apple"
  ],
  "pear": [
    "@Pears, raw",
    "მსხალი",
    "pear"
  ],
  "quince": [
    "@Quinces, raw",
    "კომში",
    "quince"
  ],
  "fig": [
    "@Figs, raw",
    "ლეღვი",
    "fig"
  ],
  "pumpkin": [
    "@Pumpkin, raw",
    "გოგრა",
    "pumpkin"
  ],
  "fish": [
    "@Fish, trout, rainbow, farmed, raw",
    "კალმახი",
    "trout"
  ],
  "buckwheat": [
    "@Buckwheat groats, roasted, dry",
    "წიწიბურა",
    "buckwheat"
  ],
  "lentil": [
    "@Lentils, mature seeds, cooked, boiled, without salt",
    "მოხარშული ოსპი",
    "cooked lentils"
  ],
  "greenbean": [
    "@Beans, snap, green, raw",
    "მწვანე ლობიო",
    "green beans"
  ],
  "leek": [
    "@Leeks, (bulb and lower leaf-portion), raw",
    "პრასი",
    "leek"
  ],
  "cheese": [
    "@Cheese, cottage, creamed, large or small curd",
    "ხაჭო",
    "cottage cheese"
  ],
  "creamheavy": [
    "@Cream, fluid, heavy whipping",
    "ნაღები",
    "cream"
  ],
  "raisin": [
    "168165",
    "ქიშმიში",
    "raisins"
  ],
  "apricot": [
    "@Apricots, raw",
    "გარგარი",
    "apricot"
  ],
  "peach": [
    "@Peaches, yellow, raw",
    "ატამი",
    "peach"
  ],
  "cherry": [
    "@Cherries, sour, red, raw",
    "ალუბალი",
    "sour cherry"
  ],
  "pomegranate": [
    "@Pomegranates, raw",
    "ბროწეული",
    "pomegranate"
  ],
  "celery": [
    "@Celery, raw",
    "ნიახური",
    "celery"
  ]
};
type Row = [string,string,string,number,number];
const legacyCodes = ['imeretian-khachapuri','megrelian-khachapuri','adjarian-khachapuri','lobiani','mchadi','chvishtari'];
export function buildFoods(category: string, rows: Row[]): GeorgianFood[] {
 return rows.map(([ka,en,recipe,yieldGrams,portion],i) => {
  const items = recipe.split(' ').map(token => { const [key,grams] = token.split(':'); const item = ingredients[key]; if (!item) throw new Error(`Unknown ingredient ${key}`); return {item,grams:Number(grams)}; });
  return { code: category === 'bakery' && i < 6 ? legacyCodes[i] : `${category}-${String(i+1).padStart(2,'0')}`,
   translations: { KA: {name:ka,description:'შეფასებითი რეცეპტი; წონა და კვებითი მონაცემები შეიძლება განსხვავდებოდეს.',ingredients:items.map(x=>x.item[1]).join(', ')}, EN:{name:en,description:'Estimated recipe; yield and nutrition may vary.',ingredients:items.map(x=>x.item[2]).join(', ')} },
   ingredients:items.map(x=>({usdaFdcId:x.item[0],grams:x.grams})), cookedWeightGrams:yieldGrams,
   servings:[{code:'portion',grams:portion,isDefault:true,name:{KA:'1 პორცია',EN:'1 portion'}}] };
 });
}
