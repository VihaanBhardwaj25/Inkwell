/**
 * InkWell help centre: the single source of truth for the /help page, the support assistant's
 * offline answers, and the facts the assistant's AI is allowed to use. Numbers come from the
 * pricing module so the FAQ can never drift from what the cart actually charges.
 */
import { formatINR } from "./money";
import { BULK_MIN_QTY, BULK_RATE, FREE_SHIPPING_MIN, LABEL_FEE, LABEL_MAX_CHARS, MAX_LINE_QTY, SHIPPING_FEE } from "./pricing";

export type FaqEntry = {
  id: string;
  q: string;
  a: string;
  /** Extra words shoppers use for this topic; they help search and the offline assistant match. */
  keywords: string[];
  link?: { href: string; label: string };
};

export type FaqSection = { id: string; title: string; blurb: string; entries: FaqEntry[] };

const FREE = formatINR(FREE_SHIPPING_MIN);
const SHIP = formatINR(SHIPPING_FEE);
const LABEL = formatINR(LABEL_FEE);
const PCT = `${Math.round(BULK_RATE * 100)}%`;

export const BRANDS = [
  "Apsara", "Brustro", "Camlin", "Casio", "Cello", "Classmate", "Doms", "Faber-Castell",
  "JK Paper", "Kangaro", "Kokuyo", "Navneet", "Pilot", "Staedtler", "Tombow", "Uni-ball",
];

export const FAQ: FaqSection[] = [
  {
    id: "orders",
    title: "Orders and delivery",
    blurb: "Delivery costs, where we ship, tracking and changes to an order.",
    entries: [
      {
        id: "delivery-cost",
        q: "How much does delivery cost?",
        a: `Delivery is free when your items come to ${FREE} or more after any bulk discount. Below that, delivery is a flat ${SHIP}. Name labels don't count towards the ${FREE}. Your cart shows how much more you need for free delivery.`,
        keywords: ["shipping", "shipping charge", "delivery charge", "delivery fee", "free delivery", "free shipping", "postage", "courier"],
      },
      {
        id: "delivery-areas",
        q: "Where do you deliver?",
        a: "We deliver anywhere in India with a valid 6-digit PIN code. We don't ship outside India yet.",
        keywords: ["ship", "pin code", "pincode", "location", "city", "state", "international", "abroad", "outside india", "serviceable"],
      },
      {
        id: "delivery-time",
        q: "How long does delivery take?",
        a: "Most orders are packed within one working day and arrive in 3 to 7 working days. Metro cities are usually at the faster end. Your order page shows each step as it happens.",
        keywords: ["when", "arrive", "days", "how long", "eta", "dispatch", "fast", "time", "late", "delay"],
      },
      {
        id: "track-order",
        q: "How do I track my order?",
        a: "Open Orders from the account menu. Each order shows its status: Placed, Packed, Shipped, then Delivered. Tap an order to see the full receipt.",
        keywords: ["track", "tracking", "status", "where is my order", "order status", "shipped", "delivered", "packed"],
        link: { href: "/orders", label: "Go to your orders" },
      },
      {
        id: "order-email",
        q: "Will I get an order confirmation email?",
        a: "Yes. As soon as your order is placed, we email a confirmation to the address on your account with every item, your bulk savings, delivery charge, the delivery address and a link to the order. If it isn't in your inbox within a few minutes, check your spam folder.",
        keywords: ["confirmation", "confirmation email", "receipt email", "email", "didn't get email", "no email", "invoice email", "order email"],
        link: { href: "/orders", label: "See your orders" },
      },
      {
        id: "cancel-order",
        q: "Can I cancel my order?",
        a: "Orders can be cancelled until they ship, while they still show Placed or Packed. InkWell's store team cancels orders from the admin dashboard, and a cancelled order shows Cancelled on your orders page. In this demo store no real money is charged, so there's nothing to refund.",
        keywords: ["cancel", "cancellation", "stop order", "undo", "mistake"],
      },
      {
        id: "change-order",
        q: "Can I change my order or address after placing it?",
        a: "You can't edit an order once it's placed. If something's wrong, place a new order with the right items or address. An order that hasn't shipped yet can be cancelled by the store team.",
        keywords: ["change address", "edit order", "modify", "wrong address", "update order", "add item"],
      },
      {
        id: "account-needed",
        q: "Do I need an account to order?",
        a: "Yes. Your cart, orders and reviews are saved to your account, so you need to sign in before you add to cart or check out. Creating an account takes under a minute.",
        keywords: ["guest", "guest checkout", "without account", "sign up", "register", "login required"],
        link: { href: "/signup", label: "Create an account" },
      },
      {
        id: "max-quantity",
        q: "Is there a limit on how many I can order?",
        a: `You can order up to ${MAX_LINE_QTY} of any one item per order, as long as we have that many in stock. Your cart adjusts the quantity if you ask for more than we have.`,
        keywords: ["limit", "maximum", "max", "bulk order", "wholesale", "school order", "100", "large order"],
      },
    ],
  },
  {
    id: "stock",
    title: "Stock and availability",
    blurb: "What the stock labels mean and what happens when something runs out.",
    entries: [
      {
        id: "stock-labels",
        q: "How do I know if something is in stock?",
        a: "Every product shows its stock: In stock, a count such as \"Only 6 left\" when it's running low, or Out of stock. Stock is live: it drops the moment someone places an order.",
        keywords: ["in stock", "available", "availability", "out of stock", "sold out", "only left", "inventory"],
      },
      {
        id: "stock-reserved",
        q: "Does adding an item to my cart reserve it?",
        a: "No. Stock is only taken when you place your order. If an item runs low while it's in your cart, checkout tells you exactly which items are short so you can update your cart. Nothing is charged until the whole order goes through.",
        keywords: ["reserve", "hold", "cart", "ran out", "not enough stock", "checkout failed"],
      },
      {
        id: "notify-in-stock",
        q: "Can you tell me when something is back in stock?",
        a: "Yes. On any sold-out product, tap Notify (or Notify when in stock on the product page). As soon as it's restocked we email you once with a link to add it to your cart. Tap it again to cancel. You need to be signed in so we know where to send the email.",
        keywords: ["notify", "notify me", "back in stock", "restock alert", "email when available", "out of stock alert", "sold out", "waitlist"],
      },
      {
        id: "wishlist",
        q: "How do I save products for later?",
        a: "Tap the heart on any product to add it to your wishlist. Find everything you've saved under the heart at the top of the page, with live prices and stock, and add all the in-stock items to your cart in one tap.",
        keywords: ["wishlist", "wish list", "save for later", "saved items", "favourites", "favorites", "heart", "bookmark"],
        link: { href: "/wishlist", label: "Open your wishlist" },
      },
      {
        id: "restock",
        q: "Will out-of-stock items come back?",
        a: "Yes. We restock regularly, and products come back as soon as new stock arrives. Check the product page again later.",
        keywords: ["restock", "back in stock", "notify", "when available", "sold out", "come back"],
      },
      {
        id: "brands",
        q: "Which brands do you sell?",
        a: `We stock ${BRANDS.slice(0, -1).join(", ")} and ${BRANDS.at(-1)}, across writing, paper, art and school supplies.`,
        keywords: ["brand", "brands", "camlin", "faber-castell", "classmate", "pilot", "staedtler", "kokuyo", "genuine", "original"],
        link: { href: "/shop", label: "Browse all products" },
      },
      {
        id: "product-images",
        q: "Why do the product photos look like 3D renders?",
        a: "They are. Every product image is a studio render made for InkWell, so the whole catalogue is shown at the same angle and lighting. Brand names belong to their owners.",
        keywords: ["photo", "picture", "image", "render", "real product", "looks different"],
      },
    ],
  },
  {
    id: "pricing",
    title: "Prices and bulk savings",
    blurb: "How bulk pricing works, GST, and coupons.",
    entries: [
      {
        id: "bulk-discount",
        q: "How does the bulk discount work?",
        a: `Buy ${BULK_MIN_QTY} or more of the same item and that line is automatically ${PCT} off. For example, 10 notebooks at ₹62 cost ₹558 instead of ₹620. The saving shows in your cart, at checkout and on your receipt. There's no code to enter.`,
        keywords: ["bulk", "discount", "10%", "ten percent", "savings", "offer", "deal", "buy 10", "quantity discount", "cheaper"],
      },
      {
        id: "bulk-mixed",
        q: "Does the bulk discount count different products together?",
        a: `No. The discount applies to each item separately: you need ${BULK_MIN_QTY} or more of the same product on one line. Five pens and five pencils don't qualify, but ten of the same pen does.`,
        keywords: ["combine", "mix", "different items", "total quantity", "add up"],
      },
      {
        id: "coupons",
        q: "Do you have coupon or promo codes?",
        a: `No. InkWell doesn't use codes. Savings like the ${PCT} bulk discount and free delivery over ${FREE} apply automatically.`,
        keywords: ["coupon", "promo", "promo code", "voucher", "code", "referral", "cashback"],
      },
      {
        id: "gst",
        q: "Do prices include GST?",
        a: "Yes. Every price on InkWell includes GST. Bulk discounts, delivery and name labels are shown as separate lines.",
        keywords: ["gst", "tax", "taxes", "inclusive", "invoice", "hidden charges"],
      },
      {
        id: "price-lock",
        q: "If a price changes, what do I pay?",
        a: "You pay the price shown when you place your order. Your receipt keeps that price even if it changes later.",
        keywords: ["price change", "price drop", "price increase", "different price", "price match"],
      },
    ],
  },
  {
    id: "payments",
    title: "Payments",
    blurb: "Payment methods, test payments and declines.",
    entries: [
      {
        id: "payment-methods",
        q: "Which payment methods can I use?",
        a: "You can pay by card or UPI at checkout.",
        keywords: ["pay", "payment", "card", "credit card", "debit card", "upi", "gpay", "phonepe", "paytm", "cash on delivery", "cod", "netbanking", "emi"],
      },
      {
        id: "real-money",
        q: "Will I be charged real money?",
        a: "No. InkWell is a demo store and checkout is simulated: no real money is ever charged. Use the test card 4242 4242 4242 4242 with any future expiry and any CVV, or any UPI ID such as name@okbank. Don't enter real card details.",
        keywords: ["charged", "real money", "test", "demo", "fake", "simulated", "test card", "4242"],
      },
      {
        id: "payment-declined",
        q: "Why was my payment declined?",
        a: "Check the card number, expiry date and CVV. Two test values always decline on purpose: card 4000 0000 0000 0002, and any UPI ID that starts with fail@. If a payment declines, nothing is charged and your cart is kept.",
        keywords: ["declined", "failed", "payment failed", "error", "not going through", "rejected", "4000"],
      },
      {
        id: "card-security",
        q: "Is my card information stored?",
        a: "No. Only the payment type and the last four digits are kept on your receipt, for example \"Test card •••• 4242\".",
        keywords: ["secure", "security", "safe", "stored", "save card", "privacy", "data"],
      },
    ],
  },
  {
    id: "class-lists",
    title: "Class lists",
    blurb: "Ready-made school kits you can add in one click.",
    entries: [
      {
        id: "class-lists-what",
        q: "What are class lists?",
        a: "Ready-made kits built from InkWell stock. School kits cover Class 5, Class 8 Art & Geometry and the Class 10 Board Exam. College kits are matched to your stream: Science (Engineering), Commerce, or Arts, which has an Arts & Humanities kit and a Sketching Starter kit. Each kit lists every item and quantity with a total price.",
        keywords: ["class list", "school list", "kit", "grade", "class 5", "class 8", "class 10", "college", "back to school", "supply list", "stream", "engineering", "science", "commerce", "arts", "b.tech", "b.com", "ba"],
        link: { href: "/class-lists", label: "See all class lists" },
      },
      {
        id: "college-stream",
        q: "How do I find the right college kit for my stream?",
        a: "On the class lists page, scroll to College kits and choose your stream from the Stream menu: Science (Engineering), Commerce or Arts. The kit for that stream appears straight away, and you can switch stream from any college kit's page too.",
        keywords: ["stream", "college kit", "engineering kit", "commerce kit", "arts kit", "science kit", "b.tech", "b.com", "bba", "ba", "first year", "university"],
        link: { href: "/class-lists#college", label: "See college kits" },
      },
      {
        id: "class-lists-add",
        q: "How do I add a whole class list to my cart?",
        a: "Open a class list and choose Add whole list to cart. Every item goes in at the listed quantity in one step. You can then change quantities or remove items in your cart.",
        keywords: ["add list", "add whole list", "one click", "add all", "buy list"],
      },
      {
        id: "class-lists-stock",
        q: "What if something on a class list is out of stock?",
        a: "We add everything that's available and tell you exactly which items we skipped or could only partly add. Nothing is added twice past what we have in stock.",
        keywords: ["missing item", "skipped", "out of stock", "partial", "not added"],
      },
      {
        id: "class-lists-compare",
        q: "Can I compare class lists?",
        a: "Yes. On the class lists page, tick Compare on two or more lists to see them side by side, or use Preview to see what's inside a list without leaving the page.",
        keywords: ["compare", "difference", "side by side", "preview", "which list"],
      },
      {
        id: "class-lists-bulk",
        q: "Does the bulk discount apply to class lists?",
        a: `Yes. Any item that reaches ${BULK_MIN_QTY} or more in your cart gets ${PCT} off that line, whether it came from a class list or not.`,
        keywords: ["class list discount", "list savings", "cheaper list"],
      },
    ],
  },
  {
    id: "kit-builder",
    title: "AI Kit Builder",
    blurb: "Describe what you need and get a kit picked from our stock.",
    entries: [
      {
        id: "kit-builder-what",
        q: "What is the AI Kit Builder?",
        a: "Tell it who the kit is for and your budget, for example \"Watercolour beginner kit under ₹1,000\". It picks in-stock InkWell products, explains why it chose each one, and adds the whole kit to your cart in one tap.",
        keywords: ["ai", "kit builder", "build a kit", "recommend", "suggest", "what should i buy", "gift", "beginner"],
        link: { href: "/kit-builder", label: "Open the Kit Builder" },
      },
      {
        id: "kit-builder-budget",
        q: "Will the kit stay within my budget?",
        a: `Yes. The kit never goes over the budget you name. If you don't name one, it keeps the kit to around ${formatINR(150000)}.`,
        keywords: ["budget", "under", "price limit", "over budget", "cost of kit"],
      },
      {
        id: "kit-builder-offline",
        q: "What happens when the AI isn't available?",
        a: "The Kit Builder still works. It matches your request to products by keywords instead, and labels the kit so you know how it was made.",
        keywords: ["offline", "not working", "keywords", "ai down", "fallback"],
      },
      {
        id: "kit-builder-edit",
        q: "Can I change the kit after adding it?",
        a: "Yes. Once the kit is in your cart, change quantities or remove items like anything else in your cart.",
        keywords: ["edit kit", "change kit", "remove item", "swap"],
      },
    ],
  },
  {
    id: "labels",
    title: "Name labels",
    blurb: "Printed waterproof labels for books, boxes and bottles.",
    entries: [
      {
        id: "labels-what",
        q: "What are name labels?",
        a: `A sheet of 36 waterproof printed stickers with one name, for notebooks, pencil boxes and water bottles. They cost ${LABEL} per order.`,
        keywords: ["name label", "labels", "stickers", "name stickers", "personalised", "personalized", "waterproof"],
      },
      {
        id: "labels-add",
        q: "How do I add name labels?",
        a: `Turn on Name labels in your cart, type the name (up to ${LABEL_MAX_CHARS} characters), and check the live preview. The ${LABEL} fee is added to your total and the name is printed on your receipt.`,
        keywords: ["add labels", "label name", "how to add labels", "characters", "preview"],
      },
      {
        id: "labels-multiple",
        q: "Can I order labels with different names?",
        a: "Each order carries one name. For a second name, place a separate order with labels for that name.",
        keywords: ["two names", "different names", "siblings", "multiple labels", "more labels"],
      },
    ],
  },
  {
    id: "account",
    title: "Your account",
    blurb: "Signing up, staying signed in and keeping your details safe.",
    entries: [
      {
        id: "create-account",
        q: "How do I create an account?",
        a: "Choose Sign in, then Create an account. Enter your name, email and a password of at least 8 characters with at least one letter and one number.",
        keywords: ["sign up", "register", "create account", "new account", "password rules"],
        link: { href: "/signup", label: "Create an account" },
      },
      {
        id: "stay-signed-in",
        q: "How long do I stay signed in?",
        a: "30 days on the same device and browser, unless you sign out first. Signing out ends the session straight away.",
        keywords: ["logged out", "session", "remember me", "stay logged in", "keeps logging out", "sign out", "log out"],
      },
      {
        id: "forgot-password",
        q: "I forgot my password. What can I do?",
        a: "Choose Forgot password? on the sign-in page and enter your email. We'll email you a link to choose a new password. It works once and expires in 30 minutes, and saving a new password signs you out on every other device.",
        keywords: ["forgot password", "reset password", "can't log in", "cannot sign in", "locked out", "wrong password", "change password"],
        link: { href: "/forgot-password", label: "Reset your password" },
      },
      {
        id: "change-details",
        q: "How do I change my name, email, picture or password?",
        a: "Tap your profile picture (top right) and choose Account settings. You can upload a profile picture, change your name, change your sign-in email or password (confirmed with your current password, and we email you about it), add extra emails that get copies of order confirmations, and delete your account.",
        keywords: ["change email", "change name", "update profile", "edit account", "profile picture", "photo", "avatar", "account settings", "change password", "delete account"],
        link: { href: "/account", label: "Open account settings" },
      },
      {
        id: "saved-details",
        q: "Can I save my addresses, phone numbers and payment methods?",
        a: "Yes. In Account settings you can save several delivery addresses, phone numbers, cards and UPI IDs, and pick a default for each. At checkout they appear as one-tap choices, and you can tick \"Save\" to keep a new address or card. For cards we keep only the brand, last four digits, expiry and name, never the full number or CVC.",
        keywords: ["save address", "saved address", "address book", "save card", "saved card", "payment methods", "upi", "phone number", "default address", "delete card", "remove address"],
        link: { href: "/account#addresses", label: "Manage saved details" },
      },
      {
        id: "privacy",
        q: "Who can see my orders and details?",
        a: "Only you, and the InkWell store team who pack your orders. Other shoppers can't open your orders. Your password is stored only as a secure hash, never as plain text.",
        keywords: ["privacy", "private", "data", "who can see", "personal information", "safe", "security"],
      },
    ],
  },
  {
    id: "reviews",
    title: "Reviews and reordering",
    blurb: "Writing reviews, Customers say summaries and Buy Again.",
    entries: [
      {
        id: "write-review",
        q: "How do I write a review?",
        a: "Sign in, open the product, and use Write a review. Give 1 to 5 stars, a short title and at least 10 characters about the product. You can review each product once; writing again updates your earlier review.",
        keywords: ["review", "rate", "rating", "stars", "feedback", "edit review"],
      },
      {
        id: "customers-say",
        q: "What is \"Customers say\" on a product page?",
        a: "Once a product has 3 or more reviews, InkWell sums them up in a short paragraph with tags like \"Ink: smooth\". The summary refreshes whenever a new review arrives.",
        keywords: ["customers say", "summary", "review summary", "ai summary", "tags"],
      },
      {
        id: "buy-again",
        q: "How does Buy Again work?",
        a: "On any past order, choose Buy again. Everything that's still sold and in stock goes into your cart at the same quantities, and we tell you which items we had to skip.",
        keywords: ["buy again", "reorder", "repeat order", "order again", "same order"],
        link: { href: "/orders", label: "Go to your orders" },
      },
    ],
  },
  {
    id: "returns",
    title: "Returns and problems",
    blurb: "Returns, damaged items and getting help.",
    entries: [
      {
        id: "returns-policy",
        q: "What is your returns policy?",
        a: "Unused items in their original packaging can be returned within 7 days of delivery. Personalised name labels can't be returned. In this demo store no real money is charged, so there's nothing to refund.",
        keywords: ["return", "returns", "refund", "exchange", "send back", "money back", "replacement"],
      },
      {
        id: "damaged-item",
        q: "What if an item arrives damaged or wrong?",
        a: "Let us know within 48 hours of delivery with your order number, such as IW-261209-40Y, and we'll arrange a replacement. Your order number is on your receipt and orders page.",
        keywords: ["damaged", "broken", "wrong item", "missing item", "defective", "leaking", "incorrect"],
      },
      {
        id: "contact",
        q: "How do I contact InkWell?",
        a: "Ask the InkWell assistant: the Help button in the corner of every page. It answers questions about orders, delivery, prices, products and your account. InkWell is a demo store, so there's no phone line, and our emails come from an address that doesn't take replies.",
        keywords: ["contact", "support", "help", "customer care", "phone", "email", "talk to someone", "human", "agent"],
      },
      {
        id: "assistant-scope",
        q: "What can the InkWell assistant help with?",
        a: "Anything about shopping at InkWell: orders and delivery, prices and bulk savings, payments, class lists, the Kit Builder, name labels, your account, and our products and stock. It only answers questions about InkWell, so it won't help with general knowledge, homework, maths or code.",
        keywords: ["assistant", "chatbot", "bot", "what can you do", "ai assistant"],
      },
    ],
  },
];

export type FlatFaq = FaqEntry & { section: string; sectionTitle: string };

export const ALL_FAQ: FlatFaq[] = FAQ.flatMap((s) => s.entries.map((e) => ({ ...e, section: s.id, sectionTitle: s.title })));

export function faqById(id: string): FlatFaq | undefined {
  return ALL_FAQ.find((e) => e.id === id);
}
