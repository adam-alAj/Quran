package org.qrl.database

import androidx.room.Database
import androidx.room.Entity
import androidx.room.PrimaryKey
import androidx.room.RoomDatabase

@Entity(tableName = "core_metadata")
data class CoreMetadataEntity(
    @PrimaryKey val key: String,
    val value: String,
)

@Database(entities = [CoreMetadataEntity::class], version = 1, exportSchema = true)
abstract class QrlDatabase : RoomDatabase()
