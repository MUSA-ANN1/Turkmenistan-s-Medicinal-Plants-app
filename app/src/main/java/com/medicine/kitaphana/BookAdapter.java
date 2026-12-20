package com.medicine.kitaphana;

import android.content.Context;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ImageView;

import androidx.annotation.NonNull;
import androidx.recyclerview.widget.RecyclerView;

import java.util.ArrayList;
import java.util.List;

public class BookAdapter extends RecyclerView.Adapter<BookAdapter.BookViewHolder> {

    public interface OnBookClickListener {
        void onBookClick(int bookNumber);
    }

    private final Context context;
    private final List<Book> allBooks;
    private final List<Book> visibleBooks = new ArrayList<>();
    private final OnBookClickListener listener;

    public BookAdapter(Context context, List<Book> allBooks, OnBookClickListener listener) {
        this.context = context;
        this.allBooks = allBooks;
        this.listener = listener;
        visibleBooks.addAll(allBooks);
    }

    @NonNull
    @Override
    public BookViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View view = LayoutInflater.from(context).inflate(R.layout.item_book, parent, false);
        return new BookViewHolder(view);
    }

    @Override
    public void onBindViewHolder(@NonNull BookViewHolder holder, int position) {
        Book book = visibleBooks.get(position);
        holder.bookImage.setImageResource(book.getDrawableRes());
        holder.itemView.setOnClickListener(v -> listener.onBookClick(book.getBookNumber()));
    }

    @Override
    public int getItemCount() {
        return visibleBooks.size();
    }

    // Call this after updating Book.visible flags on allBooks
    public void refreshFilter() {
        visibleBooks.clear();
        for (Book b : allBooks) {
            if (b.isVisible()) visibleBooks.add(b);
        }
        notifyDataSetChanged();
    }

    static class BookViewHolder extends RecyclerView.ViewHolder {
        ImageView bookImage;

        BookViewHolder(@NonNull View itemView) {
            super(itemView);
            bookImage = itemView.findViewById(R.id.bookImage);
        }
    }
}