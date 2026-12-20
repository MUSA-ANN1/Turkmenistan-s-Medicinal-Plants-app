package com.medicine.kitaphana;

public class Book {
    private final int drawableRes;
    private final int bookNumber; // 1-16, used for filtering & click intent
    private boolean visible = true;

    public Book(int drawableRes, int bookNumber) {
        this.drawableRes = drawableRes;
        this.bookNumber = bookNumber;
    }

    public int getDrawableRes() {
        return drawableRes;
    }

    public int getBookNumber() {
        return bookNumber;
    }

    public boolean isVisible() {
        return visible;
    }

    public void setVisible(boolean visible) {
        this.visible = visible;
    }
}