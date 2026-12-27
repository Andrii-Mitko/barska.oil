"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";

import FormMessage from "@/components/admin/FormMessage/FormMessage";
import LabelFields from "@/components/admin/LabelFields/LabelFields";
import { readUploadedUrl, useAdminRequest } from "@/hooks/useAdminRequest";
import type { ILabelInfo } from "@/types/label";
import type { IMakukha } from "@/types/makukha";

import styles from "./MakukhaEditForm.module.css";

interface MakukhaEditFormProps {
  makukha: IMakukha;
}

export default function MakukhaEditForm({ makukha }: MakukhaEditFormProps) {
  const router = useRouter();
  const request = useAdminRequest();

  const [name, setName] = useState(makukha.name);
  // Рядок, щоб очищене поле лишалось порожнім, а не ставало 0
  const [pricePerKg, setPricePerKg] = useState(String(makukha.pricePerKg));
  const [inStock, setInStock] = useState(makukha.inStock);
  const [description, setDescription] = useState(makukha.description ?? "");
  const [label, setLabel] = useState<ILabelInfo>(makukha.label ?? {});
  const [image, setImage] = useState(makukha.image ?? "");

  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setIsUploading(true);
    setIsSaved(false);
    setError(null);

    const formData = new FormData();
    formData.append("file", file);

    const result = await request("/api/admin/upload", {
      method: "POST",
      body: formData,
    });
    const url = result.ok ? readUploadedUrl(result.data) : null;

    if (url) {
      // Фото збережеться після «Зберегти»
      setImage(url);
    } else {
      setError(result.ok ? "Сервер не повернув адресу фото" : result.message);
    }

    setIsUploading(false);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    setIsSaving(true);
    setIsSaved(false);
    setError(null);

    const result = await request(`/api/admin/makukha/${makukha._id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name,
        pricePerKg: Number(pricePerKg),
        inStock,
        image,
        description,
        label,
      }),
    });

    if (result.ok) {
      setIsSaved(true);
      router.refresh();
    } else {
      setError(result.message);
    }

    setIsSaving(false);
  };

  return (
    <div>
      <h1 className={styles.title}>{makukha.name}</h1>

      <form className={styles.form} onSubmit={handleSubmit}>
        {image && (
          <Image
            src={image}
            alt={name}
            width={240}
            height={240}
            className={styles.imagePreview}
          />
        )}

        <div className={styles.field}>
          <label className={styles.label} htmlFor="image">
            Фото макухи
          </label>

          <input
            id="image"
            type="file"
            accept="image/*"
            className={styles.fileInput}
            onChange={handleFileChange}
            disabled={isUploading}
          />

          {isUploading && (
            <span className={styles.uploading}>Завантаження...</span>
          )}
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="name">
            Назва
          </label>

          <input
            id="name"
            className={styles.input}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="pricePerKg">
            Ціна за 1 кг (₴)
          </label>

          <input
            id="pricePerKg"
            type="number"
            min="1"
            step="1"
            required
            className={styles.input}
            value={pricePerKg}
            onChange={(event) => setPricePerKg(event.target.value)}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="description">
            Опис
          </label>

          <textarea
            id="description"
            className={styles.textarea}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>

        <LabelFields value={label} onChange={setLabel} />

        <div className={styles.checkboxRow}>
          <input
            id="inStock"
            type="checkbox"
            checked={inStock}
            onChange={(event) => setInStock(event.target.checked)}
          />

          <label htmlFor="inStock">В наявності</label>
        </div>

        <FormMessage error={error} success={isSaved ? "Збережено ✓" : null} />

        <button
          className={styles.submit}
          type="submit"
          disabled={isSaving || isUploading}
        >
          {isSaving ? "Збереження..." : "Зберегти"}
        </button>
      </form>
    </div>
  );
}
