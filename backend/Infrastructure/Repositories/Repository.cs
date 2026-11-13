using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace CrisisPlatform.Api.Infrastructure.Repositories;

/// <summary>Repository pattern: abstracts persistence so services never depend on EF specifics.</summary>
public interface IRepository<T> where T : class
{
    IQueryable<T> Query();
    Task<T?> GetAsync(int id, CancellationToken ct = default);
    Task<List<T>> ListAsync(Expression<Func<T, bool>>? predicate = null, CancellationToken ct = default);
    Task AddAsync(T entity, CancellationToken ct = default);
    Task AddRangeAsync(IEnumerable<T> entities, CancellationToken ct = default);
    void Update(T entity);
    void Remove(T entity);
}

public interface IUnitOfWork
{
    Task<int> SaveChangesAsync(CancellationToken ct = default);
    Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken ct = default);
    AppDbContext Context { get; }
}

public class EfRepository<T> : IRepository<T> where T : class
{
    private readonly AppDbContext _db;
    public EfRepository(AppDbContext db) => _db = db;
    public IQueryable<T> Query() => _db.Set<T>().AsQueryable();
    public Task<T?> GetAsync(int id, CancellationToken ct = default) => _db.Set<T>().FindAsync(new object[] { id }, ct).AsTask();
    public Task<List<T>> ListAsync(Expression<Func<T, bool>>? predicate = null, CancellationToken ct = default)
        => (predicate is null ? _db.Set<T>() : _db.Set<T>().Where(predicate)).ToListAsync(ct);
    public Task AddAsync(T entity, CancellationToken ct = default) => _db.Set<T>().AddAsync(entity, ct).AsTask();
    public Task AddRangeAsync(IEnumerable<T> entities, CancellationToken ct = default) => _db.Set<T>().AddRangeAsync(entities, ct);
    public void Update(T entity) => _db.Set<T>().Update(entity);
    public void Remove(T entity) => _db.Set<T>().Remove(entity);
}

public class EfUnitOfWork : IUnitOfWork
{
    public AppDbContext Context { get; }
    public EfUnitOfWork(AppDbContext db) => Context = db;
    public Task<int> SaveChangesAsync(CancellationToken ct = default) => Context.SaveChangesAsync(ct);
    public Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken ct = default) => Context.Database.BeginTransactionAsync(ct);
}
