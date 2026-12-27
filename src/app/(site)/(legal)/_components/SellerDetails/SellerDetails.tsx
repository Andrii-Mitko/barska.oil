import {
  SHOP_EMAIL,
  SHOP_PHONE,
  SHOP_PHONE_DISPLAY,
} from "@/lib/shop/contacts";
import { SELLER } from "@/lib/shop/seller";

export default function SellerDetails() {
  return (
    <ul>
      <li>{SELLER.fullName}</li>
      <li>Код ЄДРПОУ: {SELLER.edrpou}</li>
      <li>Місцезнаходження: {SELLER.legalAddress}</li>
      <li>Адреса виробництва: {SELLER.productionAddress}</li>
      <li>
        Телефон: <a href={`tel:${SHOP_PHONE}`}>{SHOP_PHONE_DISPLAY}</a>
      </li>
      <li>
        Пошта: <a href={`mailto:${SHOP_EMAIL}`}>{SHOP_EMAIL}</a>
      </li>
    </ul>
  );
}
